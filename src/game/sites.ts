import type { Site, SiteKind } from "./model";
import { height, random, layerRadius, SITE_INFO } from "./model";
import { createInst, base, type Ctx, type InstBase } from "./gfx";
import { kindParts } from "./siteParts";
import { onPath } from "./paths";

export function addSites(c: Ctx, sites: Site[], shadow: string) {
  const byKind = new Map<SiteKind, { idx: number; site: Site }[]>();
  sites.forEach((site, idx) => {
    const list = byKind.get(site.kind) ?? [];
    list.push({ idx, site });
    byKind.set(site.kind, list);
  });
  for (const [kind, entries] of byKind) {
    const defs = kindParts(kind, shadow);
    for (const def of defs) {
      const bases: InstBase[] = [];
      const ids: number[] = [];
      for (const { idx, site } of entries) {
        const k = 0.84 + 0.2 * (((idx * 7 + 3) % 5) / 4);
        const ry = ((idx * 13) % 7) * 0.8976 + 0.3;
        const cs = Math.cos(ry);
        const sn = Math.sin(ry);
        const sy = height(c.g, site.x, site.z);
        if (def.anim === "orbit") {
          bases.push(
            base(
              site.x,
              sy + def.y,
              site.z,
              def.w,
              def.h ?? def.w,
              def.d ?? def.w,
              idx * 1.9 + (def.phase ?? 0),
              0,
            ),
          );
        } else {
          const wx = site.x + (def.x * cs + def.z * sn) * k;
          const wz = site.z + (-def.x * sn + def.z * cs) * k;
          bases.push(
            base(
              wx,
              sy + def.y * k,
              wz,
              def.w * k,
              (def.h ?? def.w) * k,
              (def.d ?? def.w) * k,
              idx * 1.37 + (def.phase ?? 0),
              ry,
              def.rx ?? 0,
              def.rz ?? 0,
            ),
          );
        }
        ids.push(idx);
      }
      const anim = def.anim ?? null;
      createInst(c, def.geo, def.color, bases, ids, anim, {
        basic: def.basic,
        amp: anim === "orbit" ? (def.amp ?? 1) : undefined,
        orbit: anim === "orbit" ? { speed: def.orbitSpeed ?? 1 } : undefined,
      });
    }
  }
}

export function addGrass(c: Ctx) {
  const g = c.g;
  const rand = random(g.seed + ":grass");
  const n = c.quality === 1 ? 1400 : 3200;
  const bases: InstBase[] = [];
  for (let i = 0; i < n; i++) {
    const x = (rand() * 2 - 1) * g.radius;
    const z = (rand() * 2 - 1) * g.radius;
    const y = height(g, x, z);
    const shorter = i % 3 === 0;
    const sy = shorter ? 0.12 + rand() * 0.13 : 0.18 + rand() * 0.3;
    if (y > 0.33 && !onPath(x, z))
      bases.push(
        base(x, y + sy * 0.42, z, 0.1 + rand() * 0.06, sy, 0.1 + rand() * 0.06, rand() * 6.28, rand() * 6.28),
      );
  }
  createInst(c, "cone", "#c9d667", bases, bases.map(() => -1), "grass");
  const cols = ["#fff1c9", "#ffd166", "#f7a8d8"];
  cols.forEach((col, ci) => {
    const fb: InstBase[] = [];
    for (let i = 0; i < 26; i++) {
      const x = (rand() * 2 - 1) * g.radius;
      const z = (rand() * 2 - 1) * g.radius;
      const y = height(g, x, z);
      if (y > 0.3)
        fb.push(base(x, y + 0.15, z, 0.12, 0.12, 0.12, rand() * 6.28 + ci * 2));
    }
    createInst(c, "ball", col, fb, fb.map(() => -1), "sway");
  });
}

export function addMotes(
  c: Ctx,
  color: string,
  count: number,
  y0: number,
  y1: number,
  surface = false,
) {
  const g = c.g;
  const rand = random(g.seed + ":motes:" + g.layer);
  const bases: InstBase[] = [];
  const maxR = surface ? g.radius - 1.5 : layerRadius(g) - 0.8;
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2;
    const rr = Math.sqrt(rand()) * maxR;
    const x = Math.cos(a) * rr;
    const z = Math.sin(a) * rr;
    const h = height(g, x, z);
    if (surface && h < 0.15) continue;
    const sc = 0.07 + rand() * 0.08;
    bases.push(
      base(x, h + y0 + rand() * (y1 - y0), z, sc, sc, sc, rand() * 6.28, rand() * 6),
    );
  }
  createInst(c, "octa", color, bases, bases.map(() => -1), "float", {
    basic: true,
    amp: 0.42,
  });
}

export function sitePrompt(g: { layer: string }, _kind: SiteKind) {
  void g;
  return SITE_INFO[_kind].label;
}
