"use client";
import { Builder } from "./builder";
import { swimming, wildNear } from "@/game/wild";
import { ENDING, QUESTS, nearNpc } from "@/game/quests";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  type Game,
  type Sites,
  type Threat,
  type Layer,
  type ResKey,
  type Recipe,
  act,
  goal,
  step,
  near,
  island,
  layerSites,
  threats,
  nearestPortal,
  brazierTarget,
  portalReady,
  SITE_INFO,
  LAYER_INFO,
  LAYER_IDS,
  RES_INFO,
  craft,
  drinkElixir,
  houseStage,
  walkable,
  respawn,
  discover,
  conditions,
} from "@/game/model";
import { BRAZIERS, nearCache } from "@/game/puzzles";
import { save } from "@/game/storage";
import { sound } from "@/game/audio";
import { createView, type View } from "@/game/view";
import {
  MiniMap,
  MapModal,
  BagModal,
  BuildModal,
  JournalModal,
  PauseOverlay,
  type ModalName,
} from "./playWidgets";
import {
  Heart,
  Hand,
  MessageCircle,
  Wind,
  Shield,
  Swords,
  FlaskConical,
  Waves,
  Zap,
  Trees,
  Mountain,
  Pause,
  Map as MapIcon,
  Backpack,
  Hammer,
  BookOpen,
  Skull,
  Axe,
  Pickaxe,
  Sword,
  Flame,
} from "lucide-react";

const commands = [
  "help",
  "god",
  "seed",
  "time 0",
  "damage 20",
  "tp 0 0",
  "spawn",
  "layer cave",
  "give wood 10",
  "give stone 10",
  "give iron 4",
  "heal",
  "kill",
  "perf",
  "save",
  "inspect",
];

const ACTION_ICONS = {
  e: Hand,
  f: MessageCircle,
  c: Axe,
  b: Hammer,
  " ": Sword,
  v: Wind,
  g: Shield,
  r: Swords,
  q: FlaskConical,
  x: Waves,
};
function ActionIcon({ id }: { id: keyof typeof ACTION_ICONS }) {
  const Icon = ACTION_ICONS[id];
  return <Icon aria-hidden="true" />;
}

export default function Play({
  game: g,
  quality,
  quit,
}: {
  game: Game;
  quality: number;
  quit: () => void;
}) {
  const stage = useRef<HTMLDivElement>(null),
    keys = useRef(new Set<string>()),
    doAction = useRef((k: string) => {
      void k;
    }),
    viewRef = useRef<View | null>(null),
    modalRef = useRef<ModalName>(null),
    terminal = useRef(false),
    god = useRef(false),
    msgTimer = useRef(0);
  const [ending, setEnding] = useState("");
  const [hammer, setHammer] = useState<View | null>(null);
  const [modal, setModalState] = useState<ModalName>(null),
    [debug, D] = useState(false),
    [cmd, C] = useState(false),
    [text, T] = useState(""),
    [log, L] = useState("help — список команд"),
    [msg, M] = useState(""),
    [floats, setFloats] = useState<
      { id: number; text: string; tone: string; at: number }[]
    >([]),
    [hintKey, K] = useState(""),
    [stats, F] = useState(""),
    [ready, R] = useState(10),
    [err, E] = useState(""),
    [, refresh] = useState(0),
    [prompt, U] = useState("");

  const surfaceSites = useMemo(() => island(g), [g]);
  const hereSites =
    g.layer === "surface" ? surfaceSites : layerSites(g, g.layer);

  const setModal = useCallback((m: ModalName) => {
    modalRef.current = m;
    setModalState(m);
    keys.current.clear();
  }, []);

  const notify = useCallback((s: string) => {
    M(s);
    window.clearTimeout(msgTimer.current);
    msgTimer.current = window.setTimeout(() => M(""), 3400);
  }, []);

  const floatId = useRef(0);
  const popup = useCallback((text: string, tone: string) => {
    const id = ++floatId.current;
    setFloats((list) => [
      ...list.slice(-7),
      { id, text, tone, at: performance.now() },
    ]);
  }, []);

  const consoleToggle = useCallback(() => {
    terminal.current = !terminal.current;
    C(terminal.current);
    keys.current.clear();
  }, []);

  async function store() {
    const result = await save(g);
    notify(result);
    refresh((i) => i + 1);
    return result;
  }

  function uiCraft(id: Recipe["id"]) {
    sound.unlock();
    const text = craft(g, id);
    notify(text);
    if (!text.includes("Не хватает") && !text.includes("уже")) {
      sound.play("craft");
      if (g.hp > 0) viewRef.current?.trigger("craft");
    }
    refresh((i) => i + 1);
  }
  function uiElixir() {
    sound.unlock();
    const text = drinkElixir(g);
    notify(text);
    if (text.startsWith("Эликсир выпит")) {
      sound.play("elixir");
      viewRef.current?.trigger("drink");
    }
    refresh((i) => i + 1);
  }
  function uiBuild() {
    sound.unlock();
    const before = houseStage(g);
    const text = act(g, surfaceSites, "b");
    notify(text);
    if (houseStage(g) > before) {
      sound.play("build");
      setModal(null);
    }
    refresh((i) => i + 1);
  }

  useEffect(() => {
    let end = false,
      id = 0,
      cleanup = () => {};
    const held = keys.current;
    const sites = island(g);
    const layerCache = new Map<string, Sites>();
    let lastHit = -500;
    let pauseSimUntil = 0;
    let lastFxAt = 0;
    let stepAt = 0;
    let lastHpSeen = g.hp;
    let lastHurtSeen = g.combat.hurtAt;
    const sitesFor = () => {
      if (g.layer === "surface") return sites;
      let s = layerCache.get(g.layer);
      if (!s) {
        s = layerSites(g, g.layer);
        layerCache.set(g.layer, s);
      }
      return s;
    };
    function action(k: string) {
      if (modalRef.current || terminal.current) return;
      if (k === " ") {
        const now = performance.now();
        if (now - lastHit < 300) return;
        lastHit = now;
      }
      let anim: [string, { x: number; z: number }?] | null = null;
      if (k === " ") {
        let tgt: { x: number; z: number } | null = null;
        let best = 2.9;
        if (g.layer === "surface" && g.foe.hp > 0) {
          const d = Math.hypot(g.foe.x - g.x, g.foe.z - g.z);
          if (d <= best) {
            best = d;
            tgt = g.foe;
          }
        }
        for (const f of g.foes) {
          if (f.layer !== g.layer || f.hp <= 0) continue;
          const d = Math.hypot(f.x - g.x, f.z - g.z);
          if (d <= best) {
            best = d;
            tgt = f;
          }
        }
        anim = tgt ? ["attack", { x: tgt.x, z: tgt.z }] : ["attack"];
      } else if (k === "e") {
        const list = sitesFor();
        const i = near(g, list);
        const b = BRAZIERS[brazierTarget(g, list)];
        if (b) anim = ["interact", { x: b.x, z: b.z }];
        else if (i < 0 && wildNear(g)) {
          const w = wildNear(g)!;
          const like = w.kind === "rock" ? "rock" : w.kind === "pearl" ? null : "tree";
          anim = [like ? SITE_INFO[like].action : "interact", { x: w.x, z: w.z }];
        } else if (i < 0 && nearCache(g) >= 0) anim = ["interact"];
        else if (i >= 0) {
          const site = list[i];
          anim = [
            SITE_INFO[site.kind].action,
            { x: site.x, z: site.z },
          ];
        }
      } else if (k === "b") anim = ["build"];
      else if (k === "c") anim = ["craft"];
      else if (k === "v") anim = ["dash"];
      else if (k === "g") anim = ["guard"];
      else if (k === "r") anim = ["heavy"];
      else if (k === "f") {
        const p = nearestPortal(g);
        anim = p ? ["interact", { x: p.x, z: p.z }] : ["interact"];
      }
      const hitBefore = g.combat.hitAt;
      const dmgBefore = g.combat.hitDmg;
      const result = act(g, sites, k);
      if (k === "q" && result.startsWith("Эликсир выпит"))
        anim = ["drink"];
      if (anim && g.hp > 0) viewRef.current?.trigger(anim[0], anim[1]);
      const landed = g.combat.hitAt !== hitBefore || g.combat.hitDmg !== dmgBefore;
      if (landed) {
        const power = k === "r" ? 1 : 0.65;
        viewRef.current?.impact(power);
        sound.play(k === "r" ? "heavy" : "hit");
        if (/повержен|пал/.test(result))
          sound.play(result.includes("Владыка") ? "boss" : "death");
        popup(String(g.combat.hitDmg), k === "r" ? "crit" : "hit");
        pauseSimUntil = performance.now() + (k === "r" ? 95 : 60);
      } else if (k === "v" && result === "Рывок!")
        sound.play("dash");
      else if (k === "g" && result === "Блок поднят")
        sound.play("block");
      else if (k === "e" && anim) sound.play("gather");
      else if (k === "f" && result.startsWith("Вы вошли")) sound.play("portal");
      else if (k === "q" && result.startsWith("Эликсир выпит"))
        sound.play("elixir");
      else if (k === "c" && !result.includes("Не хватает") && !result.includes("уже"))
        sound.play("craft");
      else if (k === "b" && /фундамент|стен|кровл/i.test(result))
        sound.play("build");
      notify(result);
      if (result.startsWith(ENDING)) setEnding(result);
      refresh((i) => i + 1);
    }
    doAction.current = action;

    function key(e: KeyboardEvent) {
      sound.unlock();
      if (e.code === "F3") {
        e.preventDefault();
        if (!e.repeat) D((d) => !d);
        return;
      }
      const open = modalRef.current;
      if (open) {
        if (e.repeat) return;
        if (
          e.code === "Escape" ||
          (e.code === "KeyM" && open === "map") ||
          (e.code === "KeyI" && open === "bag") ||
          (e.code === "KeyH" && open === "build") ||
          (e.code === "KeyJ" && open === "journal")
        ) {
          e.preventDefault();
          setModal(null);
        }
        return;
      }
      if (terminal.current) {
        if (!e.repeat && (e.code === "Backquote" || e.code === "Escape")) {
          e.preventDefault();
          consoleToggle();
        }
        return;
      }
      if (e.code === "Backquote") {
        e.preventDefault();
        if (!e.repeat) consoleToggle();
        return;
      }
      if (e.code === "Escape") {
        e.preventDefault();
        if (!e.repeat) setModal("pause");
        return;
      }
      if (e.repeat) return;
      if (e.code === "KeyM") {
        e.preventDefault();
        if (g.hp > 0) setModal("map");
        return;
      }
      if (e.code === "KeyI") {
        e.preventDefault();
        if (g.hp > 0) setModal("bag");
        return;
      }
      if (e.code === "KeyJ") {
        e.preventDefault();
        if (g.hp > 0) setModal("journal");
        return;
      }
      if (e.code === "KeyH") {
        e.preventDefault();
        if (g.hp > 0) setModal("build");
        return;
      }
      if (!g.hp) return;
      if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
        held.add("shift");
        return;
      }
      const k =
        e.code === "Space"
          ? " "
          : e.code.startsWith("Key")
            ? e.code.slice(3).toLowerCase()
            : "";
      if (!k) return;
      held.add(k);
      if (
        k === "e" ||
        k === "b" ||
        k === "c" ||
        k === "f" ||
        k === "q" ||
        k === "v" ||
        k === "g" ||
        k === "r" ||
        k === "x" ||
        k === " "
      ) {
        e.preventDefault();
        action(k);
      }
    }
    const up = (e: KeyboardEvent) => {
      if (e.code === "ShiftLeft" || e.code === "ShiftRight")
        held.delete("shift");
      else if (e.code === "Space") held.delete(" ");
      else if (e.code.startsWith("Key")) held.delete(e.code.slice(3).toLowerCase());
    };
    const blur = () => held.clear();
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    const autosave = () => {
      if (g.hp)
        void save(g).then((s) => {
          if (s !== "Игра сохранена") notify(s);
        });
    };
    const interval = setInterval(autosave, 30000);
    window.addEventListener("pagehide", autosave);
    function fail(e: unknown) {
      console.error("[engine]", e);
      R(100);
      E(
        "Ошибка 3D: " +
          String(e) +
          " • Проверьте WebGL2 и аппаратное ускорение.",
      );
    }
    const cv = document.createElement("canvas");
    cv.setAttribute("aria-hidden", "true");
    stage.current?.appendChild(cv);
    createView(cv, g, quality, (n) => {
      if (!end) R(n);
    })
      .then((view) => {
        if (end) {
          try {
            view.dispose();
          } catch (e) {
            console.error(e);
          }
          return;
        }
        viewRef.current = view;
        cleanup = view.dispose;
        let last = performance.now(),
          sample = last,
          frames = 0,
          hud = 0,
          cpu = 0,
          reduceAfter = performance.now() + 3000;
        function frame(now: number) {
          if (end) return;
          try {
            const dt = Math.min(0.15, Math.max(0, (now - last) / 1000));
            last = now;
            if (!modalRef.current && !terminal.current) {
              const t = performance.now();
              if (g.hp > 0) {
                if (now >= pauseSimUntil)
                  step(
                    g,
                    dt,
                    +held.has("d") - +held.has("a"),
                    +held.has("s") - +held.has("w"),
                    held.has("shift"),
                  );
                if (god.current) g.hp = 100;
              }
              view.draw();
              if (g.hp <= 0 && lastHpSeen > 0) {
                sound.play("death");
                view.impact(1);
              }
              lastHpSeen = g.hp;
              if (g.combat.hurtAt !== lastHurtSeen && now - lastFxAt > 260) {
                lastHurtSeen = g.combat.hurtAt;
                lastFxAt = now;
                if (g.combat.hurtDmg === -1) {
                  sound.play("parry");
                  popup("Парир!", "parry");
                  view.impact(0.85);
                } else if (g.combat.hurtDmg > 0) {
                  sound.play("hurt");
                  popup(`−${Math.ceil(g.combat.hurtDmg)}`, "hurt");
                  view.impact(0.5);
                  pauseSimUntil = Math.max(pauseSimUntil, now + 45);
                }
              }
              if (g.hp > 0 && Math.hypot(g.vx, g.vz) > 1.5 && now - stepAt > 340) {
                stepAt = now;
                sound.play("step", Math.max(-0.6, Math.min(0.6, g.vx / 6)));
              }
              cpu += performance.now() - t;
              frames++;
              if (now - hud > 100) {
                refresh((i) => i + 1);
                hud = now;
                const list = sitesFor();
                discover(g, list);
                const i = near(g, list);
                let p = "";
                if (brazierTarget(g, list) >= 0) p = "E • Жаровня";
                else if (i >= 0) p = `E • ${SITE_INFO[list[i].kind].label}`;
                else if (nearNpc(g) >= 0) p = `F • Поговорить: ${QUESTS[nearNpc(g)].npc}`;
                else if (wildNear(g)) p = "E • Добыть";
                else if (nearCache(g) >= 0) p = "E • Тайник";
                else {
                  const portal = nearestPortal(g);
                  if (portal)
                    p = portalReady(g, portal)
                      ? `F • ${portal.label}`
                      : "F • Портал спит";
                }
                let tip = "";
                let want = "";
                if (!g.axe) {
                  if (g.wood >= 2 && g.stone >= 2) {
                    tip = "Создайте топор • C";
                    want = "c";
                  } else {
                    tip = "Соберите древесину и камень • E";
                    want = "e";
                  }
                } else if (!g.house) {
                  const ready = g.wood >= 4;
                  tip = ready
                    ? "Постройте укрытие • B"
                    : "Соберите 4 древесины • E";
                  want = ready ? "b" : "e";
                } else if (g.foe.hp > 0) {
                  tip = "Удар — Пробел · рывок — V · блок — G · тяжёлый — R";
                  want = " ";
                }
                U(tip ? `${p} · ${tip}` : p);
                K(want);
                let fighting = false;
                let boss = false;
                for (const t of threats(g)) {
                  if (Math.hypot(t.x - g.x, t.z - g.z) < 8) {
                    fighting = true;
                    if (t.kind === "golem" || t.kind === "warden") boss = true;
                  }
                }
                sound.setTheme(boss ? "boss" : fighting ? "combat" : "menu");
                setFloats((items) =>
                  items.filter((f) => now - f.at < 900),
                );
              }
              if (now - sample >= 1000) {
                const fps = (frames * 1000) / (now - sample);
                const surfaceTaken = g.taken.filter(
                  (k) => k >= 0 && k < 1000,
                ).length;
                F(
                  `${fps.toFixed(0)} FPS • ${(1000 / fps).toFixed(1)} ms • CPU ${(cpu / frames).toFixed(1)} ms\n${view.stats()}\nСемя ${g.seed} • слой ${g.layer} • ресурсов ${sites.length - surfaceTaken} • ${g.x.toFixed(1)}, ${g.z.toFixed(1)}`,
                );
                if (fps < 35 && now >= reduceAfter) view.reduce();
                sample = now;
                frames = cpu = 0;
              }
            } else {
              sample = now;
              frames = cpu = 0;
            }
            id = requestAnimationFrame(frame);
          } catch (e) {
            fail(e);
          }
        }
        frame(last);
        R(100);
      })
      .catch(fail);
    return () => {
      end = true;
      cancelAnimationFrame(id);
      clearTimeout(msgTimer.current);
      clearInterval(interval);
      window.removeEventListener("pagehide", autosave);
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      viewRef.current = null;
      try {
        cleanup();
      } catch (e) {
        console.error(e);
      }
      cv.remove();
    };
  }, [g, quality, notify, popup, setModal, consoleToggle]);

  function command() {
    const [c, a, b] = text.trim().split(/\s+/);
    T("");
    let s = "Неизвестная команда или аргумент";
    if (!c) return;
    if (c === "help") s = commands.join(" • ");
    if (c === "god") {
      god.current = !god.current;
      s = "god: " + god.current;
    }
    if (c === "seed") s = g.seed;
    if (c === "inspect") s = JSON.stringify(g);
    if (c === "save") {
      void store().then(L);
      return;
    }
    if (c === "perf") {
      D((v) => !v);
      s = "F3";
    }
    L(change(g, c, a, b, s));
    refresh((i) => i + 1);
  }

  const list = threats(g);
  const cond = conditions(g);
  let nearest: Threat | null = null;
  let nearestDist = Infinity;
  for (const t of list) {
    const d = Math.hypot(t.x - g.x, t.z - g.z);
    if (d < nearestDist) {
      nearestDist = d;
      nearest = t;
    }
  }
  const hs = houseStage(g);
  const layerInfo = LAYER_INFO[g.layer];
  const buildLabel =
    hs >= 3
      ? "Дом ✓"
      : hs === 2
        ? "B · Кровля"
        : hs === 1
          ? "B · Стены"
          : "B · Дом";
  const openIfAlive = (m: ModalName) => {
    if (g.hp > 0) setModal(m);
  };

  return (
    <main className={`play${g.dive ? " diving" : ""} w-${cond.weather}${cond.night ? " night" : ""}`}>
      {ending && (
        <div className="endingScreen" role="dialog" aria-label="Концовка">
          <h2>Архипелаг спасён</h2>
          <p>{ending}</p>
          <button type="button" onClick={() => setEnding("")}>
            Остаться в мире
          </button>
        </div>
      )}
      <div className="stage" ref={stage} />
      <section className="hud">
        <div className="hudTop">
          <strong>
            {g.name} · {layerInfo.name}
          </strong>
          <em className="layerChip">{layerInfo.subtitle}</em>
        </div>
        <div className="vitals">
          <div className="vital hp">
            <span className="hearts" aria-hidden="true">
              {Array.from({ length: 10 }, (_, i) => (
                <span key={i}>
                  <Heart />
                  <i style={{ width: `${Math.max(0, Math.min(10, g.hp - i * 10)) * 10}%` }}>
                    <Heart />
                  </i>
                </span>
              ))}
            </span>
            <b>{Math.ceil(g.hp)}</b>
          </div>
          <div className="vital en">
            <Zap />
            <span className="bar">
              <i style={{ width: `${Math.max(0, Math.min(100, g.energy))}%` }} />
            </span>
            <b>{Math.floor(g.energy)}</b>
          </div>
        </div>
        <div className="resRow">
          <span title="Древесина">
            <Trees />
            {g.wood}
          </span>
          <span title="Камень">
            <Mountain />
            {g.stone}
          </span>
          {(
            [
              "fiber",
              "berry",
              "mushroom",
              "iron",
              "crystal",
              "essence",
              "elixir",
              "resin",
              "venom",
              "prism",
              "frost",
            ] as const
          ).filter((k) => g.bag[k] > 0).map((k) => (
            <span key={k} title={RES_INFO[k].name}>
              <i style={{ background: RES_INFO[k].color }} />
              {g.bag[k]}
            </span>
          ))}
          {(g.axe || g.gear.pick || g.gear.blade || g.gear.torch) && (
            <span className="gearIcons">
              {g.axe && (
                <span title="Топор">
                  <Axe />
                </span>
              )}
              {g.gear.pick && (
                <span title="Кирка">
                  <Pickaxe />
                </span>
              )}
              {g.gear.blade && (
                <span title="Клинок">
                  <Sword />
                </span>
              )}
              {g.gear.torch && (
                <span title="Факел">
                  <Flame />
                </span>
              )}
            </span>
          )}
        </div>
        {g.air < 100 && <div className="goalLine">Воздух: {Math.ceil(g.air)}%</div>}
        <div className="goalLine">{goal(g)}</div>
        <div className="stateRow">
          <span>
            {cond.night ? "Ночь" : "День"} ·{" "}
            {cond.weather === "clear"
              ? "Ясно"
              : cond.weather === "rain"
                ? "Дождь"
                : cond.weather === "fog"
                  ? "Туман"
                  : "Ветер"}
          </span>
          {g.buff.kind && g.time < g.buff.until && (
            <span className="buffChip">
              {g.buff.kind === "satiety"
                ? "Сытость"
                : g.buff.kind === "swift"
                  ? "Скорость"
                  : "Иммунитет"}{" "}
              {Math.ceil(g.buff.until - g.time)} с
            </span>
          )}
        </div>
        {nearest && (
          <div className="threatLine">
            <Skull />
            <span>
              {nearest.name} · {Math.ceil(nearest.hp)}/{nearest.max} HP
            </span>
            <small>
              {Math.abs(nearest.x - g.x) > Math.abs(nearest.z - g.z)
                ? nearest.x >= g.x ? "→" : "←"
                : nearest.z >= g.z ? "↓" : "↑"}{" "}
              {Math.round(nearestDist)} м
            </small>
          </div>
        )}
      </section>

      {hammer && (
        <Builder g={g} view={hammer} onClose={() => setHammer(null)} />
      )}
      <div className="sideBar">
        <button className="pause" aria-label="Молот" title="Молот: строительство из деталей" onClick={() => setHammer(hammer ? null : viewRef.current)}>
          <Hammer />
        </button>
        <button
          className="pause"
          aria-label="Пауза"
          title="Пауза (Esc)"
          onClick={() => setModal("pause")}
        >
          <Pause />
        </button>
        <button
          className="pause"
          aria-label="Карта мира"
          title="Карта мира (M)"
          data-key="M"
          onClick={() => openIfAlive("map")}
        >
          <MapIcon />
        </button>
        <button
          className="pause"
          aria-label="Сумка и ремёсла"
          title="Сумка (I)"
          data-key="I"
          onClick={() => openIfAlive("bag")}
        >
          <Backpack />
        </button>
        <button
          className="pause"
          aria-label="Стройка"
          title="Стройка (H)"
          data-key="H"
          onClick={() => openIfAlive("build")}
        >
          <Hammer />
        </button>
        <button
          className="pause"
          aria-label="Журнал"
          title="Журнал (J)"
          data-key="J"
          onClick={() => openIfAlive("journal")}
        >
          <BookOpen />
        </button>
      </div>
      <MiniMap g={g} sites={hereSites} onOpen={() => openIfAlive("map")} />

      {modal === "map" && <MapModal g={g} onClose={() => setModal(null)} />}
      {modal === "bag" && (
        <BagModal
          g={g}
          msg={msg}
          onClose={() => setModal(null)}
          onCraft={uiCraft}
          onElixir={uiElixir}
        />
      )}
      {modal === "build" && (
        <BuildModal
          g={g}
          msg={msg}
          onClose={() => setModal(null)}
          onBuild={uiBuild}
        />
      )}
      {modal === "journal" && (
        <JournalModal g={g} onClose={() => setModal(null)} />
      )}

      {debug && <pre>{stats || "Сбор метрик…"}</pre>}

      <div className="floaters" aria-hidden="true">
        {floats.map((f) => (
          <span
            key={f.id}
            className={`floater ${f.tone}`}
            style={{
              left: `${44 + ((f.id * 17) % 14)}%`,
              top: `${32 + ((f.id * 11) % 12)}%`,
            }}
          >
            {f.text}
          </span>
        ))}
      </div>

      <div className="actions">
        <p>{msg || prompt}</p>
        <div className="row">
          {(
            [
              ["e", "E", "Взять", prompt.startsWith("E ")],
              ["f", "F", prompt.includes("Поговорить") ? "Говорить" : "Перейти", prompt.startsWith("F ")],
              ["c", "C", "Топор", !g.axe],
              ["b", "B", buildLabel.replace(/^B · /, ""), g.axe && houseStage(g) < 3],
              [" ", "Пробел", "Удар", true],
              ["v", "V", "Рывок", !!nearest],
              ["g", "G", "Блок", !!nearest],
              ["r", "R", "Тяжёлый", !!nearest],
              ["x", "X", g.dive ? "Всплыть" : "Нырнуть", swimming(g)],
              ["q", "Q", `Эликсир ${g.bag.elixir}`, g.bag.elixir > 0 && g.hp < 100],
            ] as const
          )
            .filter(([k, , , show]) => show || hintKey === k)
            .map(([k, key, label]) => (
              <button
                key={k}
                className={hintKey === k ? "hot" : undefined}
                onClick={(e) => {
                  e.currentTarget.blur();
                  sound.unlock();
                  doAction.current(k);
                }}
              >
                <kbd>{key}</kbd>
                <ActionIcon id={k} />
                <span>{label}</span>
              </button>
            ))}
        </div>
        <details>
          <summary>Все клавиши</summary>
          <small>
            WASD: движение · Shift: бег · Пробел: удар · V: рывок · G: блок · R:
            тяжёлый удар · E: сбор · F: переход и разговор · I: сумка · M: карта
            · J: журнал · H: стройка · Esc: пауза
          </small>
        </details>
      </div>
      <div className="pad">
        {["w", "a", "s", "d"].map((k, i) => (
          <button
            key={k}
            aria-label={["Вперёд", "Влево", "Назад", "Вправо"][i]}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              keys.current.add(k);
            }}
            onLostPointerCapture={() => keys.current.delete(k)}
          >
            {"↑←↓→"[i]}
          </button>
        ))}
      </div>
      {ready < 100 && !err && (
        <div className="loading">
          Создание мира · {ready}%
          <progress value={ready} max={100} />
        </div>
      )}
      {(modal === "pause" || !g.hp) && (
        <PauseOverlay
          g={g}
          msg={msg}
          dead={!g.hp}
          onResume={() => setModal(null)}
          onRespawn={() => {
            respawn(g);
            setModal(null);
            refresh((i) => i + 1);
          }}
          onSave={() => {
            void store();
          }}
          onQuit={async () => {
            if (!g.hp || (await store()) !== "Ошибка сохранения") quit();
          }}
        />
      )}
      {cmd && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            command();
          }}
        >
          <div>{log}</div>
          <input
            autoFocus
            placeholder="Команда · Esc закрыть"
            list="commands"
            value={text}
            onChange={(e) => T(e.target.value)}
          />
          <datalist id="commands">
            {commands.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </datalist>
        </form>
      )}
      {err && (
        <div className="shade">
          <article>
            {err}
            <button onClick={quit}>В меню</button>
          </article>
        </div>
      )}
    </main>
  );
}

function change(g: Game, c: string, a: string, b: string, s: string) {
  if (c === "time" && +a >= 0 && +a < 1e6) {
    g.time = +a;
    s = "Время: " + a;
  }
  if (c === "damage" && +a >= 0 && +a <= 100) {
    g.hp = Math.max(0, g.hp - Number(a));
    s = "HP: " + g.hp;
  }
  if (c === "tp") {
    if (a !== undefined && b !== undefined && a !== "" && b !== "" && Number.isFinite(+a) && Number.isFinite(+b)) {
      if (walkable(g, +a, +b)) {
        g.x = +a;
        g.z = +b;
        g.vx = 0;
        g.vz = 0;
        s = "Переход выполнен";
      } else s = "Туда нельзя пройти";
    } else s = "Формат: tp x z";
  }
  if (c === "spawn") {
    g.foe = { x: 5, z: -4, hp: 100 };
    s = "Страж призван";
  }
  if (c === "layer") {
    if ((LAYER_IDS as readonly string[]).includes(a)) {
      g.layer = a as Layer;
      g.x = 0;
      g.z = 0;
      g.vx = 0;
      g.vz = 0;
      s = "Слой: " + LAYER_INFO[a as Layer].name;
    } else s = "Слои: " + LAYER_IDS.join(", ");
  }
  if (c === "give" && a) {
    const n = Math.max(1, Math.min(9999, Math.floor(Number(b) || 1)));
    if (a === "wood") {
      g.wood += n;
      s = `Древесина +${n}`;
    } else if (a === "stone") {
      g.stone += n;
      s = `Камень +${n}`;
    } else if (a in RES_INFO) {
      g.bag[a as keyof typeof g.bag] += n;
      s = `${RES_INFO[a as ResKey].name} +${n}`;
    } else {
      s = "Ресурсы: wood, stone, fiber, berry, mushroom, crystal, iron, essence, elixir";
    }
  }
  if (c === "heal") {
    g.hp = 100;
    g.energy = 100;
    s = "Здоровье и силы восстановлены";
  }
  if (c === "kill") {
    let n = 0;
    if (g.layer === "surface" && g.foe.hp > 0) {
      g.foe.hp = 0;
      n++;
    }
    for (const f of g.foes) {
      if (f.layer === g.layer && f.hp > 0) {
        f.hp = 0;
        n++;
      }
    }
    s = `Повержено врагов: ${n}`;
  }
  return s;
}
