"use client";
import { pathPoints } from "@/game/paths";
import { QUESTS, questDone } from "@/game/quests";
import { useMemo, useState, type ReactNode } from "react";
import {
  X,
  Compass,
  Backpack,
  Hammer,
  BookOpen,
  Check,
  FlaskConical,
  Axe,
  Pickaxe,
  Sword,
  Flame,
  Heart,
  Layers,
  Skull,
  Sparkles,
  Save,
  LogOut,
} from "lucide-react";
import {
  type Game,
  type Layer,
  type Sites,
  type ResKey,
  type Recipe,
  type FoeKind,
  LAYER_IDS,
  LAYER_INFO,
  PORTALS,
  SITE_INFO,
  FOE_INFO,
  FOE_KINDS,
  FOE_SPAWNS,
  RES_INFO,
  RECIPES,
  BUILD_STAGES,
  layerRadius,
  layerSites,
  isTaken,
  isDiscovered,
  threats,
  canCraft,
  recipeKnown,
  TROPHIES,
  hasTrophy,
  hasGear,
  amount,
  buildStatus,
  houseStage,
  portalReady,
  height,
  goal,
} from "@/game/model";
import { BRAZIERS, PUZZLES, cacheOpened, caches, puzzleAt, solved } from "@/game/puzzles";
import { layerTitle } from "./layers";

export type ModalName = "map" | "bag" | "build" | "journal" | "pause" | null;

const BIG_SITE: SiteKindSet = new Set([
  "tree",
  "pine",
  "birch",
  "rock",
  "ore",
  "crystal",
  "obelisk",
  "iceCrystal",
  "prismShard",
]);
type SiteKindSet = Set<string>;

function Sheet({
  label,
  wide,
  className,
  onClose,
  children,
}: {
  label: string;
  wide?: boolean;
  className?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div
      className="shade"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <article
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={(wide ? "wide " : "") + (className ?? "")}
      >
        <button className="close" aria-label="Закрыть" onClick={onClose}>
          <X />
        </button>
        {children}
      </article>
    </div>
  );
}

export function MiniMap({
  g,
  sites,
  onOpen,
}: {
  g: Game;
  sites: Sites;
  onOpen: () => void;
}) {
  const layer = g.layer;
  const R = layer === "surface" ? 10.5 : 7.4;
  const u = R / 10.5;
  const info = LAYER_INFO[layer];
  const speed = Math.hypot(g.vx, g.vz);
  const deg = speed > 0.3 ? (Math.atan2(g.vx, g.vz) * 180) / Math.PI : 0;
  const list = threats(g);
  const portals = PORTALS.filter((p) => p.layer === layer);
  return (
    <button
      type="button"
      className="minimapBtn"
      aria-label="Открыть карту мира"
      title="Карта мира (M)"
      onClick={onOpen}
    >
      <svg
        className={`minimap mm-${layer}`}
        viewBox={`${g.x - R} ${g.z - R} ${R * 2} ${R * 2}`}
        aria-hidden="true"
      >
        <defs>
          <clipPath id="miniClip">
            <circle cx={g.x} cy={g.z} r={R - 0.14} />
          </clipPath>
          <radialGradient id="miniBg" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={info.sky} stopOpacity="0.95" />
            <stop offset="100%" stopColor="#040b12" stopOpacity="0.98" />
          </radialGradient>
        </defs>
        <g clipPath="url(#miniClip)">
          <rect
            x={g.x - R}
            y={g.z - R}
            width={R * 2}
            height={R * 2}
            fill="url(#miniBg)"
          />
          {[0.34, 0.67].map((f) => (
            <circle
              key={f}
              cx={g.x}
              cy={g.z}
              r={R * f}
              fill="none"
              stroke="#e9d3a2"
              strokeOpacity="0.16"
              strokeWidth={0.07 * u}
            />
          ))}
          <line
            x1={g.x - R}
            x2={g.x + R}
            y1={g.z}
            y2={g.z}
            stroke="#e9d3a2"
            strokeOpacity="0.12"
            strokeWidth={0.06 * u}
          />
          <line
            x1={g.x}
            x2={g.x}
            y1={g.z - R}
            y2={g.z + R}
            stroke="#e9d3a2"
            strokeOpacity="0.12"
            strokeWidth={0.06 * u}
          />
          <SecretMarks g={g} layer={layer} u={u} />
        {portals.map((p) => {
            const s = 0.72 * u;
            return (
              <rect
                key={p.id}
                x={p.x - s / 2}
                y={p.z - s / 2}
                width={s}
                height={s}
                fill={portalReady(g, p) ? "#7fe9ff" : "#67737c"}
                stroke="#04121a"
                strokeWidth={0.1 * u}
                transform={`rotate(45 ${p.x} ${p.z})`}
              />
            );
          })}
          {g.house && layer === "surface" && (
            <rect
              x={g.house.x - 0.55 * u}
              y={g.house.z - 0.55 * u}
              width={1.1 * u}
              height={1.1 * u}
              rx={0.15 * u}
              fill="#ffcb45"
              stroke="#4a2d08"
              strokeWidth={0.1 * u}
            />
          )}
          {sites.map((s, i) =>
            isTaken(g, layer, i) || !isDiscovered(g, layer, i) ? null : (
              <circle
                key={i}
                cx={s.x}
                cy={s.z}
                r={(BIG_SITE.has(s.kind) ? 0.42 : 0.32) * u}
                fill={SITE_INFO[s.kind].color}
                stroke="#04121a"
                strokeOpacity="0.7"
                strokeWidth={0.07 * u}
              />
            ),
          )}
          <SecretMarks g={g} layer={layer} u={u} />
          {list.map((t) => (
            <g key={t.id}>
              <circle
                cx={t.x}
                cy={t.z}
                r={
                  (t.kind === "warden" || t.kind === "golem" || t.guardian
                    ? 0.85
                    : 0.62) * u
                }
                fill="#ff4d2e"
                stroke="#ffe1c7"
                strokeWidth={0.12 * u}
              />
              <circle cx={t.x} cy={t.z} r={0.26 * u} fill="#ffd9b8" />
            </g>
          ))}
          <circle
            cx={g.x}
            cy={g.z}
            r={1.25 * u}
            fill="none"
            stroke="#ffffff"
            strokeOpacity="0.35"
            strokeWidth={0.08 * u}
          />
          <g transform={`translate(${g.x} ${g.z}) rotate(${deg})`}>
            <polygon
              points={`0,${0.82 * u} ${0.5 * u},${-0.42 * u} 0,${-0.18 * u} ${-0.5 * u},${-0.42 * u}`}
              fill="#ffffff"
              stroke="#0b2530"
              strokeWidth={0.12 * u}
            />
          </g>
        </g>
        <circle
          cx={g.x}
          cy={g.z}
          r={R - 0.06}
          fill="none"
          stroke="#d7b374"
          strokeWidth={0.12 * u}
          strokeOpacity="0.75"
        />
      </svg>
      <span className="miniLabel">{layerTitle(layer)}</span>
    </button>
  );
}

export function Chart({ g, layer }: { g: Game; layer: Layer }) {
  const surface = layer === "surface";
  const R = surface ? g.radius + 3 : layerRadius(g, layer) + 1.2;
  const u = R / 21;
  const sites = useMemo(() => layerSites(g, layer), [g, layer]);
  const edge = useMemo(() => {
    if (!surface) return "";
    const probe = { ...g, layer: "surface" as const };
    return Array.from({ length: 240 }, (_, i) => {
      const a = (i * Math.PI) / 120;
      const x = Math.cos(a);
      const z = Math.sin(a);
      let r = g.radius + 3;
      while (r > 1 && height(probe, r * x, r * z) < 0.04) r -= 0.1;
      return `${(r * x).toFixed(2)},${(r * z).toFixed(2)}`;
    }).join(" ");
  }, [g, surface]);
  const portals = PORTALS.filter((p) => p.layer === layer);
  const markers: {
    x: number;
    z: number;
    kind: FoeKind;
    hp: number;
    max: number;
    name: string;
  }[] = [];
  if (surface && g.foe.hp > 0)
    markers.push({
      x: g.foe.x,
      z: g.foe.z,
      kind: "guardian",
      hp: g.foe.hp,
      max: 100,
      name: FOE_INFO.guardian.name,
    });
  for (const f of g.foes)
    if (f.layer === layer && f.hp > 0)
      markers.push({
        x: f.x,
        z: f.z,
        kind: f.kind,
        hp: f.hp,
        max: f.max,
        name: FOE_INFO[f.kind].name,
      });
  const heroHere = g.layer === layer;
  return (
    <svg
      className="chart"
      viewBox={`${-R} ${-R} ${R * 2} ${R * 2}`}
      role="img"
      aria-label={`Карта: ${LAYER_INFO[layer].name}`}
    >
      <defs>
        <radialGradient id="chartBg" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={LAYER_INFO[layer].sky} />
          <stop offset="68%" stopColor="#0e2230" />
          <stop offset="100%" stopColor="#061019" />
        </radialGradient>
        <clipPath id="chartClip">
          <circle cx="0" cy="0" r={R - 0.3} />
        </clipPath>
      </defs>
      <circle cx="0" cy="0" r={R} fill="url(#chartBg)" />
      <g clipPath="url(#chartClip)">
        {surface ? (
          <>
            <polygon
              points={edge}
              fill="#4d7a55"
              stroke="#7fd4d8"
              strokeOpacity="0.35"
              strokeWidth={1.5 * u}
              strokeLinejoin="round"
            />
            <polygon
              points={edge}
              fill="#3f6b4b"
              stroke="#e2c07f"
              strokeWidth={0.28 * u}
              strokeLinejoin="round"
            />
            {g.house && (
              <g>
                <rect
                  x={g.house.x - 1.1}
                  y={g.house.z - 1.1}
                  width="2.2"
                  height="2.2"
                  rx={0.25 * u}
                  fill="#ffcb45"
                  stroke="#4a2d08"
                  strokeWidth={0.22 * u}
                />
                <title>Дом</title>
              </g>
            )}
          </>
        ) : (
          <>
            <circle
              cx="0"
              cy="0"
              r={layerRadius(g, layer)}
              fill="#1a2c36"
              stroke="#c49e66"
              strokeOpacity="0.6"
              strokeWidth={0.24 * u}
            />
            {[0.55, 0.25].map((f) => (
              <circle
                key={f}
                cx="0"
                cy="0"
                r={layerRadius(g, layer) * f}
                fill="none"
                stroke="#e2c07f"
                strokeOpacity="0.15"
                strokeWidth={0.18 * u}
              />
            ))}
          </>
        )}
        {sites.map((s, i) => {
          if (isTaken(g, layer, i) || !isDiscovered(g, layer, i)) return null;
          const col = SITE_INFO[s.kind].color;
          if (s.kind === "chest")
            return (
              <rect
                key={i}
                x={s.x - 0.42 * u}
                y={s.z - 0.42 * u}
                width={0.84 * u}
                height={0.84 * u}
                rx={0.12 * u}
                fill={col}
                stroke="#3a2408"
                strokeWidth={0.14 * u}
              >
                <title>{SITE_INFO[s.kind].label}</title>
              </rect>
            );
          const diamond = s.kind === "shard" || s.kind === "essence";
          return (
            <circle
              key={i}
              cx={s.x}
              cy={s.z}
              r={(BIG_SITE.has(s.kind) ? 0.62 : 0.44) * u}
              fill={col}
              stroke={diamond ? "#ffffff" : "#05121a"}
              strokeOpacity={diamond ? 0.75 : 0.85}
              strokeWidth={0.12 * u}
            >
              <title>{SITE_INFO[s.kind].label}</title>
            </circle>
          );
        })}
        {portals.map((p) => {
          const s = 1.15 * u;
          const col = portalReady(g, p) ? "#7fe9ff" : "#7c8a94";
          return (
            <g key={p.id}>
              <rect
                x={p.x - s / 2}
                y={p.z - s / 2}
                width={s}
                height={s}
                fill={col}
                stroke="#04121a"
                strokeWidth={0.16 * u}
                transform={`rotate(45 ${p.x} ${p.z})`}
              />
              <title>{p.label}</title>
            </g>
          );
        })}
        {markers.map((t, i) => {
          const big = t.kind === "warden" || t.kind === "golem" || t.kind === "guardian";
          const rr = (big ? 1.05 : 0.74) * u;
          const frac = Math.max(0, Math.min(1, t.hp / t.max));
          return (
            <g key={i}>
              <circle
                cx={t.x}
                cy={t.z}
                r={rr}
                fill="none"
                stroke="#ffb08a"
                strokeOpacity="0.45"
                strokeWidth={0.22 * u}
              />
              <circle
                cx={t.x}
                cy={t.z}
                r={rr}
                fill="none"
                stroke="#ffd9b8"
                strokeWidth={0.22 * u}
                strokeDasharray={`${(2 * Math.PI * rr * frac).toFixed(2)} ${(2 * Math.PI * rr).toFixed(2)}`}
                transform={`rotate(-90 ${t.x} ${t.z})`}
              />
              <circle
                cx={t.x}
                cy={t.z}
                r={rr * 0.62}
                fill="#ff4d2e"
                stroke="#ffe1c7"
                strokeWidth={0.12 * u}
              >
                <title>{`${t.name} · ${Math.ceil(t.hp)} HP`}</title>
              </circle>
            </g>
          );
        })}
        {heroHere && (
          <g>
            <circle
              cx={g.x}
              cy={g.z}
              r={1.15 * u}
              fill="#ffffff"
              fillOpacity="0.18"
            />
            <circle
              cx={g.x}
              cy={g.z}
              r={0.72 * u}
              fill="#ffffff"
              stroke="#112430"
              strokeWidth={0.2 * u}
            >
              <title>Герой</title>
            </circle>
          </g>
        )}
      </g>
      <circle
        cx="0"
        cy="0"
        r={R - 0.14}
        fill="none"
        stroke="#c49e66"
        strokeWidth={0.32 * u}
      />
      {(
        [
          ["С", 0, -R + 1.7],
          ["Ю", 0, R - 0.75],
          ["З", -R + 1.05, 0.55],
          ["В", R - 1.05, 0.55],
        ] as const
      ).map(([t, x, y]) => (
        <text
          key={t}
          x={x}
          y={y}
          textAnchor="middle"
          fontSize={1.8 * u}
          fill="#f6e3b9"
          fillOpacity="0.75"
          fontFamily="Cinzel, serif"
        >
          {t}
        </text>
      ))}
    </svg>
  );
}

export function MapModal({ g, onClose }: { g: Game; onClose: () => void }) {
  const [layer, setLayer] = useState<Layer>(g.layer);
  const sites = useMemo(() => layerSites(g, layer), [g, layer]);
  const markers = useMemo(() => {
    const n: string[] = [];
    if (layer === "surface" && g.foe.hp > 0) n.push("guardian");
    for (const f of g.foes) if (f.layer === layer && f.hp > 0) n.push(f.kind);
    return n;
  }, [g, layer]);
  const present = useMemo(() => {
    const map = new Map<string, { color: string; count: number }>();
    sites.forEach((s, i) => {
      if (isTaken(g, layer, i) || !isDiscovered(g, layer, i)) return;
      const info = SITE_INFO[s.kind];
      const cur = map.get(info.label) ?? { color: info.color, count: 0 };
      cur.count++;
      map.set(info.label, cur);
    });
    return [...map.entries()].map(([label, v]) => ({ label, ...v }));
  }, [g, layer, sites]);
  const info = LAYER_INFO[layer];
  return (
    <Sheet label="Карта мира" wide className="mapCard" onClose={onClose}>
      <h2>
        <Compass /> Карта мира
      </h2>
      <div className="layerTabs">
        {LAYER_IDS.map((id) => (
          <button
            key={id}
            type="button"
            className={id === layer ? "active" : ""}
            onClick={() => setLayer(id)}
          >
            <i style={{ background: LAYER_INFO[id].sky }} />
            <span>{layerTitle(id)}</span>
            {id === g.layer && <em>вы здесь</em>}
          </button>
        ))}
      </div>
      <div className="mapHead">
        <strong>{info.name}</strong>
        <small>{info.subtitle}</small>
      </div>
      <Chart g={g} layer={layer} />
      <p className="mapLore">{info.lore}</p>
      <div className="legend">
        <span>
          <i className="dot hero" /> Герой
        </span>
        <span>
          <i className="dot foe" /> Враги: {markers.length}
        </span>
        <span>
          <i className="dot portal" /> Переход
        </span>
        {layer === "surface" && (
          <span>
            <i className="dot home" /> Дом
          </span>
        )}
        {present.map((p) => (
          <span key={p.label}>
            <i className="dot" style={{ background: p.color }} /> {p.label} ({p.count})
          </span>
        ))}
      </div>
      <button className="gold" onClick={onClose}>
        Закрыть карту
      </button>
    </Sheet>
  );
}

const RES_ORDER: ResKey[] = [
  "wood",
  "stone",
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
];

export function BagModal({
  g,
  msg,
  onClose,
  onCraft,
  onElixir,
}: {
  g: Game;
  msg: string;
  onClose: () => void;
  onCraft: (id: Recipe["id"]) => void;
  onElixir: () => void;
}) {
  return (
    <Sheet label="Сумка и ремёсла" wide className="bagCard" onClose={onClose}>
      <h2>
        <Backpack /> Сумка и ремёсла
      </h2>
      {msg && <p className="feedback">{msg}</p>}
      <section className="resGrid">
        {RES_ORDER.map((k) => (
          <div key={k} className="resCell">
            <i style={{ background: RES_INFO[k].color }} />
            <small>{RES_INFO[k].name}</small>
            <b>{amount(g, k)}</b>
          </div>
        ))}
      </section>
      <section className="gearRow">
        <span className={g.axe ? "on" : ""}>
          <Axe /> Топор {g.axe ? "✓" : "—"}
        </span>
        <span className={g.gear.pick ? "on" : ""}>
          <Pickaxe /> Кирка {g.gear.pick ? "✓" : "—"}
        </span>
        <span className={g.gear.blade ? "on" : ""}>
          <Sword /> Клинок {g.gear.blade ? "✓" : "—"}
        </span>
        <span className={g.gear.torch ? "on" : ""}>
          <Flame /> Факел {g.gear.torch ? "✓" : "—"}
        </span>
      </section>
      <h3>Рецепты</h3>
      <div className="recipeList">
        {RECIPES.map((r) => {
          const done = r.once && hasGear(g, r.id);
          const known = recipeKnown(g, r);
          const ok = canCraft(g, r.id);
          return (
            <div
              key={r.id}
              className={
                "recipe" +
                (!known ? " locked" : done ? " done" : ok ? " ready" : "")
              }
            >
              <div className="recipeInfo">
                <strong>{r.name}</strong>
                <small>
                  {r.desc}
                  {r.station ? ` · ${r.station === "workbench" ? "верстак" : r.station === "furnace" ? "печь" : "алхимия"}` : ""}
                  {!known && r.need
                    ? ` · откроется: ${r.need.startsWith("layer:") ? LAYER_INFO[r.need.slice(6) as Layer].name : RECIPES.find((x) => x.id === r.need)?.name ?? r.need}`
                    : ""}
                </small>
                <div className="costRow">
                  {Object.entries(r.cost).map(([k, n]) => {
                    const key = k as ResKey;
                    const have = amount(g, key);
                    return (
                      <span key={k} className={have >= (n ?? 0) ? "have" : "lack"}>
                        <i
                          style={{
                            width: 7,
                            height: 7,
                            borderRadius: 2,
                            background: RES_INFO[key].color,
                            display: "inline-block",
                          }}
                        />
                        {RES_INFO[key].name} {have}/{n}
                      </span>
                    );
                  })}
                </div>
              </div>
              {done ? (
                <span className="badge">
                  <Check /> Готово
                </span>
              ) : (
                <button
                  type="button"
                  className={ok ? "gold" : ""}
                  disabled={!ok}
                  onClick={() => onCraft(r.id)}
                >
                  {r.id === "axe" ? (
                    <Axe />
                  ) : r.id === "pick" ? (
                    <Pickaxe />
                  ) : r.id === "blade" ? (
                    <Sword />
                  ) : r.id === "torch" ? (
                    <Flame />
                  ) : (
                    <FlaskConical />
                  )}
                  {known ? "Создать" : "Не открыто"}
                </button>
              )}
            </div>
          );
        })}
      </div>
      <div className="elixirRow">
        <span>
          <FlaskConical /> Эликсиры в сумке: <b>{g.bag.elixir}</b>
        </span>
        <button
          type="button"
          disabled={g.bag.elixir <= 0 || g.hp >= 100 || g.hp <= 0}
          onClick={onElixir}
        >
          Выпить (Q) · +45 HP
        </button>
      </div>
      <p className="hintLine">
        Кирка нужна для руды, кристаллов и призм. Верстак, печь и алхимический
        стол открывают новые рецепты по мере прогресса. Еда и зелья действуют
        сразу после создания, эффект длится до конца боя или несколько минут.
      </p>
      <button className="gold" onClick={onClose}>
        Закрыть сумку
      </button>
    </Sheet>
  );
}

export function BuildModal({
  g,
  msg,
  onClose,
  onBuild,
}: {
  g: Game;
  msg: string;
  onClose: () => void;
  onBuild: () => void;
}) {
  const bs = buildStatus(g);
  const stage = houseStage(g);
  return (
    <Sheet label="Стройка и убежище" wide className="buildCard" onClose={onClose}>
      <h2>
        <Hammer /> Стройка и убежище
      </h2>
      {msg && <p className="feedback">{msg}</p>}
      <div className="buildSteps">
        {BUILD_STAGES.map((s, i) => {
          const idx = i + 1;
          const done = stage >= idx;
          const current = !done && stage + 1 === idx;
          return (
            <div
              key={s.name}
              className={
                "buildStep" + (done ? " done" : current ? " current" : "")
              }
            >
              <div className="stepHead">
                <span className="stepNum">{done ? <Check /> : idx}</span>
                <strong>{s.name}</strong>
                {done && <em>готово</em>}
                {current && <em>сейчас</em>}
              </div>
              <small>{s.desc}</small>
              <div className="costRow">
                {s.wood > 0 && (
                  <span className={g.wood >= s.wood ? "have" : "lack"}>
                    Древесина {g.wood}/{s.wood}
                  </span>
                )}
                {s.stone > 0 && (
                  <span className={g.stone >= s.stone ? "have" : "lack"}>
                    Камень {g.stone}/{s.stone}
                  </span>
                )}
                {s.fiber > 0 && (
                  <span
                    className={g.bag.fiber >= s.fiber ? "have" : "lack"}
                  >
                    Волокно {g.bag.fiber}/{s.fiber}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <p className={"buildStatus" + (bs.ok ? " ok" : "")}>
        {bs.complete
          ? "Укрытие полностью построено. Отдых рядом с домом восстанавливает здоровье."
          : bs.reason || `Следующий этап: ${bs.next?.name}`}
      </p>
      <button className="gold" disabled={!bs.ok} onClick={onBuild}>
        <Hammer />
        {bs.complete
          ? "Укрытие готово"
          : stage === 0
            ? "Заложить фундамент"
            : stage === 1
              ? "Возвести стены"
              : "Завершить кровлю"}
      </button>
      <small className="hintLine">
        B — быстрая постройка. Для следующего этапа подойдите к дому ближе 4,5 м.
        Строить можно только на поверхности острова.
      </small>
      <button onClick={onClose}>Закрыть</button>
    </Sheet>
  );
}

const BEHAVIOR: Record<string, string> = {
  guardian: "Страж",
  melee: "Ближний бой",
  charge: "Рывок",
  fly: "Полёт",
};

const J_TABS = [
  ["world", "Слои мира"],
  ["quests", "Задания"],
  ["bestiary", "Бестиарий"],
  ["controls", "Управление"],
] as const;
type JTab = (typeof J_TABS)[number][0];

const CONTROLS: [string, string][] = [
  ["WASD / стрелки", "Движение с инерцией"],
  ["Shift", "Бег (расходует выносливость)"],
  ["E", "Собрать ресурс рядом"],
  ["C", "Создать топор из 2 древесины и 2 камня"],
  ["B", "Построить дом или следующий этап"],
  ["Пробел", "Удар по ближайшему врагу"],
  ["F", "Войти в портал или выйти из слоя"],
  ["Q", "Выпить эликсир (+45 HP)"],
  ["I", "Сумка, ресурсы и рецепты"],
  ["H", "Стройка и этапы дома"],
  ["J", "Журнал: слои, бестиарий, управление"],
  ["M", "Карта мира"],
  ["Esc", "Пауза и меню"],
  ["F3", "Метрики производительности"],
  ["Ё / `", "Консоль разработчика"],
];

function foeStatus(g: Game, kind: FoeKind) {
  if (kind === "guardian")
    return g.foe.hp > 0 ? `Жив · ${Math.ceil(g.foe.hp)} HP` : "Повержен";
  const list = g.foes.filter((f) => f.kind === kind);
  const alive = list.filter((f) => f.hp > 0);
  if (!list.length) return "Не встречался";
  return alive.length
    ? `Жив · ${alive.length} шт · ${Math.ceil(alive.reduce((a, f) => a + f.hp, 0))} HP`
    : "Повержен";
}

/** Braziers of visited layers, plus caches once the Titan rune is known. */
function SecretMarks({ g, layer, u }: { g: Game; layer: Layer; u: number }) {
  const braziers = puzzleAt(layer) && g.visited.includes(layer) ? BRAZIERS : [];
  const hidden =
    layer === "surface" && g.unlocks.includes("rune")
      ? caches(g).filter((c) => !cacheOpened(g, c.i))
      : [];
  const trail = layer === "surface" ? pathPoints(g.x - 40, g.z - 40, 80, 1.4) : [];
  return (
    <>
      {trail.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.z} r={p.kind === "paved" ? 0.6 : 0.4} fill={p.kind === "paved" ? "#c9ccc6" : "#b59a68"} opacity={0.8} />
      ))}
      {QUESTS.filter((q) => q.layer === layer && g.visited.includes(layer)).map((q) => (
        <circle key={q.npc} cx={q.x} cy={q.z} r={0.55 * u} fill={q.color} stroke="#ffffff" strokeWidth={0.16 * u}>
          <title>{q.npc}</title>
        </circle>
      ))}
      {braziers.map((b) => (
        <circle key={`b${b.x},${b.z}`} cx={b.x} cy={b.z} r={0.4 * u} fill="#ffb347">
          <title>Жаровня</title>
        </circle>
      ))}
      {hidden.map((c) => (
        <circle key={c.i} cx={c.x} cy={c.z} r={0.4 * u} fill="none" stroke="#ffd166" strokeWidth={0.16 * u}>
          <title>Тайник</title>
        </circle>
      ))}
    </>
  );
}

export function JournalModal({ g, onClose }: { g: Game; onClose: () => void }) {
  const [tab, setTab] = useState<JTab>("world");
  return (
    <Sheet label="Журнал странника" wide className="journalCard" onClose={onClose}>
      <h2>
        <BookOpen /> Журнал странника
      </h2>
      <div className="layerTabs">
        {J_TABS.map(([id, name]) => (
          <button
            key={id}
            type="button"
            className={tab === id ? "active" : ""}
            onClick={() => setTab(id)}
          >
            <span>{name}</span>
          </button>
        ))}
      </div>
      {tab === "quests" && (
        <div className="journalList">
          {QUESTS.map((q, i) => (
            <div key={q.title} className="journalItem">
              <div className="itemHead">
                <strong>{q.title}</strong>
                <span className="badge">
                  {questDone(g, i) ? "выполнено" : i && !questDone(g, i - 1) ? "закрыто" : "активно"}
                </span>
              </div>
              <small>
                {q.npc}, {LAYER_INFO[q.layer].name}. {q.ask}
                {Object.entries(q.cost).map(([k, n]) => ` ${RES_INFO[k as ResKey].name}: ${n}.`)}
              </small>
            </div>
          ))}
        </div>
      )}
      {tab === "world" && (
        <div className="journalList">
          {TROPHIES.filter((t) => hasTrophy(g, t.boss)).map((t) => (
            <div key={t.boss} className="journalItem">
              <div className="itemHead">
                <strong>{t.name}</strong>
                <span className="badge">награда</span>
              </div>
              <small>{t.desc}</small>
            </div>
          ))}
          {PUZZLES.map((p) => (
            <div key={p.layer} className="journalItem">
              <div className="itemHead">
                <strong>{p.name}</strong>
                <span className="badge">
                  {solved(g, p.layer) ? "раскрыто" : "не раскрыто"}
                </span>
              </div>
              <small>Зажгите три жаровни в верном порядке: {p.text}.</small>
            </div>
          ))}
          {LAYER_IDS.map((id) => {
            const info = LAYER_INFO[id];
            const links = PORTALS.filter((p) => p.layer === id);
            return (
              <div
                key={id}
                className={"journalItem" + (id === g.layer ? " current" : "")}
              >
                <div className="itemHead">
                  <i style={{ background: info.sky }} />
                  <strong>{info.name}</strong>
                  <em>{info.subtitle}</em>
                  {id === g.layer && <span className="badge">вы здесь</span>}
                </div>
                <small>{info.lore}</small>
                <div className="costRow">
                  {links.map((p) => (
                    <span key={p.id} className="portalLink">
                      <Sparkles /> {p.label} → {layerTitle(p.to)}
                      {p.needs === "golem" && !portalReady(g, p)
                        ? " (спит)"
                        : ""}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
      {tab === "bestiary" && (
        <div className="journalList">
          {FOE_KINDS.map((kind) => {
            const info = FOE_INFO[kind];
            const layers = Array.from(
              new Set(
                kind === "guardian"
                  ? ["surface"]
                  : FOE_SPAWNS.filter((s) => s.kind === kind).map((s) => s.layer),
              ),
            );
            const status = foeStatus(g, kind);
            const dead = status === "Повержен";
            return (
              <div
                key={kind}
                className={"journalItem" + (dead ? " done" : "")}
              >
                <div className="itemHead">
                  <Skull />
                  <strong>{info.name}</strong>
                  <em>{BEHAVIOR[info.behavior]}</em>
                  <span className={"badge" + (dead ? "" : " alive")}>
                    {status}
                  </span>
                </div>
                <small>{info.lore}</small>
                <div className="costRow">
                  <span>HP {info.hp}</span>
                  <span>Урон {info.dmg} / {info.hardDmg}</span>
                  <span>Скорость {info.speed}</span>
                  <span>
                    Обитает:{" "}
                    {layers.map((l) => LAYER_INFO[l as Layer].name).join(", ")}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {tab === "controls" && (
        <div className="keysList">
          {CONTROLS.map(([k, v]) => (
            <div key={k}>
              <kbd>{k}</kbd>
              <span>{v}</span>
            </div>
          ))}
        </div>
      )}
      <button className="gold" onClick={onClose}>
        Закрыть журнал
      </button>
    </Sheet>
  );
}

export function PauseOverlay({
  g,
  msg,
  dead,
  onResume,
  onRespawn,
  onSave,
  onQuit,
}: {
  g: Game;
  msg: string;
  dead: boolean;
  onResume: () => void;
  onRespawn: () => void;
  onSave: () => void;
  onQuit: () => void;
}) {
  return (
    <div className="shade">
      <article
        className="pauseCard"
        role="dialog"
        aria-modal="true"
        aria-label={dead ? "Возрождение" : "Пауза"}
      >
        <div className="pauseCrest">{dead ? <Skull /> : <Compass />}</div>
        <h2>{dead ? "Вы пали" : "Пауза"}</h2>
        {msg && <p className="feedback">{msg}</p>}
        {!dead && (
          <div className="pauseStats">
            <span>
              <Compass /> {LAYER_INFO[g.layer].name}
            </span>
            <span>
              <Layers /> Семя {g.seed}
            </span>
            <span>
              <Heart /> {Math.ceil(g.hp)} HP
            </span>
            <span>
              <Sparkles /> {Math.floor(g.time)} с
            </span>
          </div>
        )}
        <p className="goalBox">
          {dead
            ? "Дух леса вернёт вас к дому. Постройки и собранные сокровища сохранятся."
            : goal(g)}
        </p>
        <button className="gold" onClick={dead ? onRespawn : onResume}>
          {dead ? "Возродиться" : "Продолжить"}
        </button>
        {!dead && (
          <button onClick={onSave}>
            <Save /> Сохранить игру
          </button>
        )}
        <button onClick={onQuit}>
          <LogOut /> {dead ? "В главное меню" : "Сохранить и выйти"}
        </button>
      </article>
    </div>
  );
}
