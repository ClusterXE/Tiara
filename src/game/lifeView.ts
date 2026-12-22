import * as T from "three/webgpu";
import { height, type Game } from "./model";
import { windAt } from "./wind";

type Critter = { x: number; z: number; seed: number };

/** Small decorative life around the hero: butterflies, ant trails, mice and wind streaks. */
export function createLifeView() {
  const group = new T.Group();
  const dummy = new T.Object3D();
  const swarm = (count: number, geo: T.BufferGeometry, color: string, opacity = 1) => {
    const mesh = new T.InstancedMesh(
      geo,
      new T.MeshBasicMaterial({ color, side: T.DoubleSide, transparent: opacity < 1, opacity }),
      count,
    );
    mesh.frustumCulled = false;
    group.add(mesh);
    const list: Critter[] = Array.from({ length: count }, (_, i) => ({ x: 1e9, z: 0, seed: i * 2.399 }));
    return { mesh, list };
  };
  const wing = new T.CircleGeometry(0.11, 5).rotateX(-Math.PI / 2);
  const butterflies = swarm(5, wing.clone().scale(1.7, 1, 1), "#ffb84d");
  const hills = swarm(2, new T.ConeGeometry(0.45, 0.4, 9), "#8a6238");
  const burrows = swarm(3, new T.CircleGeometry(0.28, 10).rotateX(-Math.PI / 2), "#2a1c12");
  const whites = swarm(3, wing.clone().scale(1.5, 1, 1), "#e9f3ff");
  const ants = swarm(24, new T.BoxGeometry(0.09, 0.04, 0.05), "#2b1d18");
  const mice = swarm(3, new T.SphereGeometry(0.14, 7, 5).scale(1.6, 0.9, 0.9), "#9b8a7c");
  const streaks = swarm(36, new T.TorusGeometry(1.1, 0.012, 3, 14, 1.3).rotateX(Math.PI / 2).rotateY(Math.PI / 2 - 0.65).translate(0, 0, -1.1), "#ffffff", 0.22);
  let last = 0;

  /** Critters left far behind reappear somewhere around the hero. */
  const keepNear = (c: Critter, g: Game, radius: number) => {
    if (Math.hypot(c.x - g.x, c.z - g.z) < radius) return;
    const a = Math.random() * Math.PI * 2;
    const r = radius * (0.25 + Math.random() * 0.7);
    c.x = g.x + Math.cos(a) * r;
    c.z = g.z + Math.sin(a) * r;
  };
  const draw = (
    s: ReturnType<typeof swarm>,
    move: (c: Critter, i: number) => { x: number; y: number; z: number; yaw: number; flap?: number } | null,
  ) => {
    s.list.forEach((c, i) => {
      const p = move(c, i);
      dummy.scale.set(p ? 1 : 0, p ? 1 : 0, p ? (p.flap ?? 1) : 0);
      if (p) {
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(0, p.yaw, 0);
      }
      dummy.updateMatrix();
      s.mesh.setMatrixAt(i, dummy.matrix);
    });
    s.mesh.instanceMatrix.needsUpdate = true;
  };

  return {
    group,
    update(g: Game, time: number) {
      const dt = Math.min(0.05, Math.max(0, time - last));
      last = time;
      group.visible = g.layer === "surface";
      if (!group.visible) return;
      const wind = windAt(time, g.x, g.z);
      const land = (x: number, z: number) => height(g, x, z);
      for (const s of [butterflies, whites])
        draw(s, (c) => {
          keepNear(c, g, 18);
          c.x += (Math.sin(time * 0.9 + c.seed) + wind.x * 0.6) * dt;
          c.z += (Math.cos(time * 0.7 + c.seed * 2) + wind.z * 0.6) * dt;
          const y = land(c.x, c.z);
          if (y < 0.1) return null;
          return {
            x: c.x, z: c.z,
            y: y + 0.9 + 0.35 * Math.sin(time * 2.2 + c.seed),
            yaw: c.seed + time * 0.4,
            flap: 0.25 + Math.abs(Math.sin(time * 14 + c.seed)),
          };
        });
      // Four trails: ants march in file around their own nest.
      draw(ants, (_, i) => {
        const nest = ants.list[i - (i % 12)];
        if (i % 12 === 0) keepNear(nest, g, 40);
        const a = time * 0.35 + (i % 12) * 0.16 + nest.seed;
        const x = nest.x + Math.cos(a) * 1.3;
        const z = nest.z + Math.sin(a * 2) * 0.55;
        const y = land(x, z);
        const yaw = -Math.atan2(Math.cos(a * 2) * 1.1, -Math.sin(a) * 1.3);
        return y < 0.1 ? null : { x, z, y: y + 0.05, yaw };
      });
      draw(hills, (_, i) => {
        const n = ants.list[i * 12];
        const y = land(n.x, n.z);
        return y < 0.1 ? null : { x: n.x, z: n.z, y: y + 0.2, yaw: 0 };
      });
      draw(burrows, (b, i) => {
        keepNear(b, g, 40);
        const y = land(b.x, b.z);
        if (y < 0.1) return null;
        // A mouse that strays or whose burrow moved returns home.
        const m = mice.list[i];
        if (Math.hypot(m.x - b.x, m.z - b.z) > 7) Object.assign(m, { x: b.x, z: b.z });
        return { x: b.x, z: b.z, y: y + 0.06, yaw: 0 };
      });
      draw(mice, (c) => {
        // Mice are out only now and then.
        if (Math.sin(time * 0.17 + c.seed * 3) < 0.4) return null;
        const d = Math.hypot(c.x - g.x, c.z - g.z);
        const scared = d < 4;
        // Mice flee from the hero, otherwise they scurry in short bursts.
        const yaw = scared ? Math.atan2(-(c.z - g.z), c.x - g.x) : c.seed + Math.sin(time * 0.6 + c.seed) * 2;
        const speed = scared ? 5 : Math.sin(time * 1.7 + c.seed) > 0.4 ? 1.4 : 0;
        const nx = c.x + Math.cos(yaw) * speed * dt;
        const nz = c.z - Math.sin(yaw) * speed * dt;
        if (land(nx, nz) > 0.1) {
          c.x = nx;
          c.z = nz;
        }
        const y = land(c.x, c.z);
        return y < 0.1 ? null : { x: c.x, z: c.z, y: y + 0.12, yaw };
      });
      draw(streaks, (c) => {
        keepNear(c, g, 22);
        const here = windAt(time, c.x, c.z).strength;
        c.x += wind.x * 9 * dt;
        c.z += wind.z * 9 * dt;
        // Each streak fades in and out by stretching, more of them during gusts.
        const life = Math.sin(time * 1.3 + c.seed);
        if (here < 0.25 || life < 0.3) return null;
        return {
          x: c.x, z: c.z,
          y: Math.max(0, land(c.x, c.z)) + 1.2 + (c.seed % 2.5) + 0.2 * Math.sin(time * 3 + c.seed),
          yaw: -Math.atan2(wind.z, wind.x),
        };
      });
    },
  };
}
