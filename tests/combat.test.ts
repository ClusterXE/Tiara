import { expect, it } from "vitest";
import {
  act,
  bossPhase,
  dash,
  foePattern,
  golemDefeated,
  guard,
  heavyAttack,
  snapshot,
  start,
  step,
  telegraph,
} from "../src/game/model";

const make = () => start("Эйра", 0, "8724", false, true);

it("dash burns stamina, covers ground and grants brief invulnerability", () => {
  const g = make();
  expect(dash(g, 1, 0)).toBe("Рывок!");
  expect(g.energy).toBe(82);
  for (let i = 0; i < 5; i++) step(g, 0.02, 0, 0);
  expect(g.x).toBeGreaterThan(0.9);
  expect(dash(g, 1, 0)).toContain("восстанавливается");

  const h = make();
  h.foe.x = h.foe.z = 0;
  dash(h, 0, 1);
  step(h, 0.02, 0, 0);
  expect(h.hp).toBe(100);
  expect(h.combat.dashUntil).toBeGreaterThan(h.time);
});

it("guard reduces damage and a well-timed parry staggers the attacker", () => {
  const g = make();
  g.foe.x = g.foe.z = 0;
  expect(guard(g)).toBe("Блок поднят");
  g.time = 0.3;
  step(g, 0.02, 0, 0);
  expect(g.hp).toBeCloseTo(99.95, 5);
  expect(guard(g)).toContain("восстанавливается");

  const p = make();
  p.foe.x = p.foe.z = 0;
  p.energy = 50;
  guard(p);
  step(p, 0.02, 0, 0);
  expect(p.hp).toBe(100);
  expect(p.energy).toBeGreaterThan(50);
  expect(p.combat.hurtDmg).toBe(-1);

  const c = make();
  c.layer = "surface";
  const boar = c.foes.find((f) => f.kind === "boar")!;
  boar.x = c.x + 0.4;
  boar.z = c.z;
  boar.state = "windup";
  boar.timer = 0.01;
  guard(c);
  step(c, 0.02, 0, 0);
  expect(c.hp).toBe(100);
  expect(boar.state).toBe("stagger");
  expect(boar.timer).toBeGreaterThan(0.7);
});

it("enemies telegraph: windup → strike → recover, stagger interrupts the chain", () => {
  const g = make();
  g.layer = "cave";
  g.x = g.z = 0;
  const crawler = g.foes.find((f) => f.kind === "crawler")!;
  crawler.x = 0.5;
  crawler.z = 0;
  for (let i = 0; i < 8; i++) step(g, 0.02, 0, 0);
  expect(crawler.state).toBe("windup");
  expect(telegraph(crawler)!.p).toBeGreaterThan(0);
  expect(g.hp).toBe(100);

  for (let i = 0; i < 16; i++) step(g, 0.02, 0, 0);
  expect(crawler.state).toBe("strike");
  expect(g.hp).toBeLessThan(100);

  crawler.state = "windup";
  crawler.timer = 0.4;
  g.gear.blade = true;
  const before = crawler.x;
  expect(act(g, [], " ")).toContain("HP");
  expect(crawler.state).toBe("stagger");
  expect(crawler.timer).toBeCloseTo(0.28, 5);
  expect(crawler.x).toBeGreaterThan(before);

  for (let i = 0; i < 40; i++) step(g, 0.02, 0, 0);
  expect(["approach", "windup", "strike", "recover"]).toContain(crawler.state);
});

it("heavy attack hits harder, knocks back and pushes a boss through its phases", () => {
  const g = make();
  g.layer = "tower2";
  const golem = g.foes.find((f) => f.kind === "golem")!;
  g.x = golem.x;
  g.z = golem.z + 1;
  g.gear.blade = true;
  expect(heavyAttack(g)).toContain("HP");
  expect(g.energy).toBe(70);
  expect(bossPhase(golem)).toBe(3);
  expect(foePattern(golem).windup).toBeLessThan(
    foePattern({ ...golem, hp: golem.max }).windup,
  );
  expect(golem.state).toBe("stagger");
  expect(golem.z).toBeLessThan(g.z);

  expect(heavyAttack(g)).toBe("Каменный страж повержен • портал пробуждён");
  expect(golemDefeated(g)).toBe(true);
  expect(snapshot.parse(JSON.parse(JSON.stringify(g)))).toEqual(g);
});

it("combat state survives the v1 snapshot round trip", () => {
  const g = make();
  g.energy = 90;
  dash(g, 0, -1);
  guard(g);
  const restored = snapshot.parse(JSON.parse(JSON.stringify(g)));
  expect(restored.combat).toEqual(g.combat);
  expect(restored.foes[0].state).toBe("approach");
  expect(restored.foes[0].timer).toBe(0);
});
