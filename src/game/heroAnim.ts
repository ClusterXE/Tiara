import * as T from "three/webgpu";
import { heroY } from "./wild";
import { type Game } from "./model";
import type { HeroRig, ToolKind } from "./actors";
import { easeOutBack } from "./gfx";

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
function kf(p: number, pts: [number, number][]) {
  for (let i = 1; i < pts.length; i++) {
    if (p <= pts[i][0]) {
      const [t0, v0] = pts[i - 1];
      const [t1, v1] = pts[i];
      return lerp(v0, v1, clamp((p - t0) / (t1 - t0 || 1), 0, 1));
    }
  }
  return pts[pts.length - 1][1];
}
function angDiff(a: number, b: number) {
  return ((((a - b + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
}
type ActKind =
  | "none"
  | "chop"
  | "mine"
  | "pick"
  | "attack"
  | "craft"
  | "build"
  | "drink"
  | "chest"
  | "shrine"
  | "interact"
  | "dash"
  | "guard"
  | "heavy"
  | "arrive"
  | "hurt";

export function createHeroAnim(
  g: Game,
  hero: HeroRig,
  slash: T.Mesh,
  slashMat: T.MeshBasicMaterial,
  pulse: T.Mesh,
  pulseMat: T.MeshBasicMaterial,
) {
  const act = { kind: "none" as ActKind, start: -10, dur: 0.5, yaw: null as number | null, dir: 1 };
  let heroYaw = 0;
  let walkPhase = 0;
  let lastHp = g.hp;
  let hurtAt = -10;
  let deathT = 0;
  let pulseStart = -10;
  let combo = 1;
  // Shared clock with the renderer: freezes during hit-stop instead of
  // racing ahead with wall-clock time.
  let time = performance.now() / 1000;

  function trigger(type: string, data?: { x?: number; z?: number }) {
    const now = time;
    const targetYaw =
      data && data.x !== undefined && data.z !== undefined
        ? Math.atan2(data.x - g.x, data.z - g.z)
        : null;
    const startPulse = (color: string) => {
      pulseStart = now;
      pulseMat.color.set(color);
    };
    if (type === "attack") {
      combo = -combo;
      act.dir = combo;
      act.kind = "attack";
      act.dur = 0.36;
    } else if (type === "chop") {
      act.kind = "chop";
      act.dur = 0.52;
    } else if (type === "mine") {
      act.kind = "mine";
      act.dur = 0.56;
    } else if (type === "pick") {
      act.kind = "pick";
      act.dur = 0.46;
    } else if (type === "craft") {
      act.kind = "craft";
      act.dur = 0.72;
      startPulse("#ffd27a");
    } else if (type === "build") {
      act.kind = "build";
      act.dur = 0.5;
      startPulse("#ffe0a0");
    } else if (type === "drink") {
      act.kind = "drink";
      act.dur = 0.62;
      startPulse("#8ef5a8");
    } else if (type === "chest") {
      act.kind = "chest";
      act.dur = 0.5;
    } else if (type === "shrine") {
      act.kind = "shrine";
      act.dur = 0.72;
      startPulse("#8ff3ff");
    } else if (type === "interact") {
      act.kind = "interact";
      act.dur = 0.42;
      startPulse("#ffd98a");
    } else if (type === "hurt") {
      act.kind = "hurt";
      act.dur = 0.32;
    } else if (type === "dash") {
      act.kind = "dash";
      act.dur = 0.3;
      startPulse("#9fe8ff");
    } else if (type === "guard") {
      act.kind = "guard";
      act.dur = 0.55;
      startPulse("#9ad8ff");
    } else if (type === "heavy") {
      combo = -combo;
      act.dir = combo;
      act.kind = "heavy";
      act.dur = 0.62;
    } else if (type === "arrive") {
      act.kind = "arrive";
      act.dur = 0.75;
    } else return;
    act.start = now;
    act.yaw = act.kind === "arrive" || act.kind === "hurt" ? null : targetYaw;
  }

  function tick(now: number, dt: number) {
    time = now;
    const hp = g.hp;
    if (hp < lastHp - 2.5 && act.kind === "none") trigger("hurt");
    if (hp < lastHp - 0.05) hurtAt = now;
    lastHp = hp;
    if (hp <= 0) deathT += dt;
    else deathT = 0;

    const tk: ToolKind | null = g.gear.blade
      ? "blade"
      : g.axe
        ? "axe"
        : g.gear.pick
          ? "pick"
          : g.gear.torch
            ? "torch"
            : null;
    for (const k of ["axe", "pick", "blade", "torch"] as ToolKind[])
      hero.tools[k].visible = k === tk;
    hero.tool.visible = tk !== null;

    const speed = Math.hypot(g.vx, g.vz);
    const moving = speed > 0.2;
    const velYaw = Math.atan2(g.vx, g.vz);
    let ap = act.kind === "none" ? 2 : (now - act.start) / act.dur;
    if (ap >= 1) {
      act.kind = "none";
      ap = 2;
    }
    const active = ap >= 0 && ap < 1;
    let desired = heroYaw;
    if (active && act.yaw !== null) desired = act.yaw;
    else if (moving) desired = velYaw;
    heroYaw += angDiff(desired, heroYaw) * (1 - Math.exp(-14 * dt));
    hero.root.rotation.y = heroYaw;

    const amp = Math.min(1.45, speed / 4.9);
    if (moving) walkPhase += dt * (4.2 + speed * 1.9);
    const sw = Math.sin(walkPhase);
    const sw2 = Math.sin(walkPhase * 2);
    const idle = 1 - Math.min(1, amp);

    let legL = sw * 0.8 * amp;
    let legR = -sw * 0.8 * amp;
    let armLx = -sw * 0.62 * amp;
    let armRx = sw * 0.62 * amp;
    let armLz = -0.1;
    let armRz = 0.1;
    let torsoX = 0.04 * amp;
    let torsoY = sw * 0.09 * amp;
    let headY = Math.sin(now * 0.55) * 0.28 * idle;
    let headX = Math.sin(now * 0.9) * 0.05 * idle - 0.02;
    let capeX = -0.15 - amp * 0.32 - sw2 * 0.07 * amp + Math.sin(now * 1.6) * 0.04;
    const strafe = moving ? clamp(angDiff(velYaw, heroYaw), -0.8, 0.8) : 0;
    let tiltX = 0.17 * Math.min(1, amp);
    let tiltZ = strafe * 0.22 + sw * 0.03 * amp + Math.sin(now * 2.1) * 0.016 * idle;
    let tiltY = 0;
    let mRotX = 0;
    let mRotY = 0;
    let mScale = 1;
    let mY = 0;
    let toolX = -0.18 + sw * 0.16 * amp + Math.sin(now * 1.7) * 0.04 * idle;

    const w = active ? Math.sin(Math.PI * clamp(ap, 0, 1)) : 0;
    slash.visible = false;
    if (active) {
      if (act.kind === "chop") {
        const u = kf(ap, [[0, 0], [0.28, -1], [0.55, 0.95], [0.82, 0.2], [1, 0]]);
        armRx = lerp(armRx, -0.75 + u * 1.6, w);
        torsoY = lerp(torsoY, -0.35 * u, w);
        torsoX = lerp(torsoX, 0.2 * Math.max(0, u), w);
        mY = -0.03 * w;
      } else if (act.kind === "mine") {
        const u = kf(ap, [[0, 0], [0.3, -1], [0.58, 0.95], [0.84, 0.2], [1, 0]]);
        armRx = lerp(armRx, -1.2 + u * 1.5, w);
        armLx = lerp(armLx, -1.0 + u * 1.3, w);
        torsoX = lerp(torsoX, 0.24 * Math.max(0, u + 0.3), w);
        mY = -0.05 * w * Math.max(0, u);
      } else if (act.kind === "pick") {
        mY = -0.15 * w;
        torsoX = lerp(torsoX, 0.4, w);
        armLx = lerp(armLx, -1.05, w);
        armRx = lerp(armRx, -1.35, w);
        headX = lerp(headX, 0.26, w);
      } else if (act.kind === "attack") {
        const u = kf(ap, [[0, 0], [0.24, -1], [0.58, 1], [0.8, 0.45], [1, 0]]);
        armRx = lerp(armRx, -0.65 + u * 1.55, w);
        armRz = 0.1 + act.dir * 0.5 * w;
        armLx = lerp(armLx, -0.45 - act.dir * 0.25, w);
        torsoY = lerp(torsoY, act.dir * 0.5 * w * clamp(u + 0.4, -1, 1), w);
        torsoX = lerp(torsoX, 0.14 * w, w);
        tiltZ += act.dir * 0.09 * w;
        tiltY = act.dir * 0.12 * w;
        if (ap > 0.16 && ap < 0.66) {
          const sp = (ap - 0.16) / 0.5;
          slash.visible = true;
          slash.rotation.y = act.dir > 0 ? 1.45 - sp * 2.9 : -1.45 + sp * 2.9;
          const ss = 0.72 + sp * 0.5;
          slash.scale.set(ss, 1, ss);
          slashMat.opacity = (1 - sp) * 0.85;
          slashMat.color.set(g.gear.blade ? "#c8f4ff" : "#ffe9a8");
        }
      } else if (act.kind === "craft") {
        const u = kf(ap, [[0, 0], [0.18, -1], [0.36, 0.85], [0.54, -1], [0.72, 0.85], [1, 0]]);
        armRx = lerp(armRx, -0.9 + u * 1.3, w);
        torsoX = lerp(torsoX, 0.22, w);
        mY = -0.035 * w * Math.abs(Math.sin(ap * Math.PI * 4));
      } else if (act.kind === "build") {
        const u = kf(ap, [[0, 0], [0.26, -1], [0.56, 0.9], [0.82, 0.2], [1, 0]]);
        armRx = lerp(armRx, -0.8 + u * 1.35, w);
        torsoX = lerp(torsoX, 0.28 * Math.max(0, u + 0.3), w);
        mY = -0.05 * w * Math.max(0, u);
      } else if (act.kind === "drink") {
        armLx = lerp(armLx, -2.4, w);
        armLz = lerp(armLz, -0.4, w);
        headX = lerp(headX, -0.45, w);
        mRotX = -0.09 * w;
      } else if (act.kind === "chest") {
        armLx = lerp(armLx, -1.55, w);
        armRx = lerp(armRx, -1.55, w);
        torsoX = lerp(torsoX, 0.32, w);
        mY = -0.07 * w;
        headX = lerp(headX, 0.22, w);
      } else if (act.kind === "shrine") {
        armLx = lerp(armLx, -2.55, w);
        armRx = lerp(armRx, -2.55, w);
        armLz = lerp(armLz, -0.5, w);
        armRz = lerp(armRz, 0.5, w);
        headX = lerp(headX, -0.3, w);
      } else if (act.kind === "interact") {
        armRx = lerp(armRx, -1.3, w);
        torsoX = lerp(torsoX, 0.14, w);
      } else if (act.kind === "dash") {
        const u = kf(ap, [[0, 0], [0.25, 1], [1, 0]]);
        tiltX = lerp(tiltX, 0.6, w);
        armLx = lerp(armLx, -0.9, w);
        armRx = lerp(armRx, 0.7, w);
        legL = lerp(legL, -0.9 * u, w);
        legR = lerp(legR, 0.9 * u, w);
        capeX = lerp(capeX, -0.9, w);
      } else if (act.kind === "guard") {
        armLx = lerp(armLx, -1.55, w);
        armRx = lerp(armRx, -1.25, w);
        armLz = lerp(armLz, -0.5, w);
        armRz = lerp(armRz, 0.5, w);
        torsoX = lerp(torsoX, 0.18, w);
        tiltX = lerp(tiltX, 0.1, w);
      } else if (act.kind === "heavy") {
        const u = kf(ap, [[0, 0], [0.4, -1.35], [0.62, 1.2], [0.85, 0.3], [1, 0]]);
        armRx = lerp(armRx, -1.3 + u * 2.0, w);
        armRz = 0.1 + act.dir * 0.65 * w;
        armLx = lerp(armLx, -0.75, w);
        torsoY = lerp(torsoY, act.dir * 0.7 * w * clamp(u + 0.3, -1, 1), w);
        torsoX = lerp(torsoX, 0.24 * w, w);
        tiltZ += act.dir * 0.14 * w;
        tiltY = act.dir * 0.2 * w;
        if (ap > 0.38 && ap < 0.8) {
          const sp = (ap - 0.38) / 0.42;
          slash.visible = true;
          slash.rotation.y = act.dir > 0 ? 1.8 - sp * 3.6 : -1.8 + sp * 3.6;
          const ss = 1.1 + sp * 0.65;
          slash.scale.set(ss, 1, ss);
          slashMat.opacity = (1 - sp) * 0.95;
          slashMat.color.set("#fff3c4");
        }
      } else if (act.kind === "arrive") {
        mRotY = (1 - ap) * Math.PI * 2 * 1.2;
        mScale = 0.25 + 0.75 * easeOutBack(clamp(ap * 1.25, 0, 1));
        tiltX = 0;
        tiltZ = 0;
      } else if (act.kind === "hurt") {
        tiltZ += Math.sin(now * 62) * 0.13 * w;
        tiltX -= 0.15 * w;
        armLx = lerp(armLx, -0.75, w);
        armRx = lerp(armRx, -0.75, w);
        headX = lerp(headX, -0.16, w);
      }
    }
    if (hp <= 0) {
      const f = Math.min(1, deathT * 2.4);
      mRotX = -f * 1.35;
      mY = -f * 0.12;
      tiltX = 0;
      tiltZ = 0;
      legL = 0;
      legR = 0;
      armLx = -0.35;
      armRx = -0.35;
      headX = 0;
    }
    const bob = moving ? Math.abs(sw) * 0.075 * Math.min(1, amp) : Math.sin(now * 2.1) * 0.016;
    hero.root.position.set(g.x, heroY(g), g.z);
    hero.tilt.position.y = bob;
    hero.tilt.rotation.set(tiltX, tiltY, tiltZ);
    hero.model.rotation.set(mRotX, mRotY, 0);
    hero.model.scale.setScalar(Math.max(0.05, mScale));
    hero.model.position.y = mY;
    hero.legL.rotation.x = legL;
    hero.legR.rotation.x = legR;
    hero.armL.rotation.x = armLx;
    hero.armL.rotation.z = armLz;
    hero.armR.rotation.x = armRx;
    hero.armR.rotation.z = armRz;
    hero.torso.rotation.x = torsoX;
    hero.torso.rotation.y = torsoY;
    hero.head.rotation.x = headX;
    hero.head.rotation.y = headY;
    hero.cape.rotation.x = capeX;
    hero.tool.rotation.x = toolX;

    const sh = hurtAt > 0 ? Math.max(0, 1 - (now - hurtAt) / 0.22) : 0;
    if (sh > 0 && hp > 0) {
      hero.tilt.rotation.z += Math.sin(now * 70) * 0.06 * sh;
      hero.model.scale.y = (hero.model.scale.x || 1) * (1 - 0.05 * Math.sin(sh * Math.PI));
    }
    const pp = (now - pulseStart) / 0.72;
    if (pp >= 0 && pp < 1) {
      pulse.visible = true;
      const ps = 0.6 + pp * 2.6;
      pulse.scale.set(ps, 1, ps);
      pulse.position.y = 0.1 + pp * 0.55;
      pulseMat.opacity = (1 - pp) * 0.85;
    } else pulse.visible = false;
  }

  return { trigger, tick, teleportReset() { lastHp = g.hp; deathT = 0; } };
}
