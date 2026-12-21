"use client";
import { useState } from "react";
import {
  Compass,
  Skull,
  FlaskConical,
  Sparkles,
  Shield,
  Layers,
  Footprints,
  Swords,
  Feather,
} from "lucide-react";
import {
  LAYER_IDS,
  LAYER_INFO,
  PORTALS,
  FOE_KINDS,
  FOE_INFO,
  FOE_SPAWNS,
  RECIPES,
  RES_INFO,
  type ResKey,
  type Layer,
  type FoeKind,
  TROPHIES,
} from "@/game/model";
import { PUZZLES } from "@/game/puzzles";
import { layerTitle } from "./layers";

const TABS = [
  ["biomes", "Биомы", Compass],
  ["bestiary", "Бестиарий", Skull],
  ["secrets", "Тайны", Compass],
  ["recipes", "Рецепты", FlaskConical],
  ["controls", "Управление", Feather],
] as const;
type Tab = (typeof TABS)[number][0];

const BEHAVIOR: Record<string, string> = {
  guardian: "Страж",
  melee: "Ближний бой",
  charge: "Рывок",
  fly: "Полёт",
};

const CONTROLS: [string, string][] = [
  ["WASD / стрелки", "Движение героя с инерцией и плавным разворотом"],
  ["Shift", "Бег: быстрее, но расходует выносливость"],
  ["E", "Собрать дерево, камень, травы или открыть сундук"],
  ["C", "Создать кремнёвый топор (2 древесины, 2 камня)"],
  ["B", "Заложить дом и возводить его этапы"],
  ["Пробел", "Удар по ближайшему врагу"],
  ["V", "Рывок с короткой неуязвимостью"],
  ["G", "Блок; в начале — идеальное парирование"],
  ["R", "Тяжёлый удар с отбрасыванием"],
  ["F", "Войти в портал или выйти из подземелья"],
  ["Q", "Выпить эликсир и восстановить 45 HP"],
  ["I", "Сумка: ресурсы, снаряжение и рецепты"],
  ["H", "Стройка: этапы дома и стоимость"],
  ["J", "Журнал: слои мира, бестиарий, управление"],
  ["M", "Карта мира и круговая мини-карта"],
  ["Esc", "Пауза, сохранение и выход в меню"],
  ["F3", "Метрики производительности"],
  ["Ё / `", "Консоль разработчика"],
];

const BIOME_ITEMS: Record<Layer, string[]> = {
  surface: [
    "Деревья, сосны и берёзы",
    "Ягоды, травы и тростник",
    "Грибы и рудные жилы",
    "Дом с тремя этапами стройки",
  ],
  cave: [
    "Светящиеся грибы",
    "Кристаллы и железная руда",
    "Гады и нетопыри",
    "Лестница на поверхность",
  ],
  tower1: [
    "Каменные служки",
    "Сундуки и кристаллы",
    "Винтовая лестница наверх",
  ],
  tower2: [
    "Каменный страж",
    "Спящий портал разлома",
    "Сундуки на этаже",
  ],
  rift: [
    "Эссенция и осколки",
    "Парящие острова",
    "Тени и Владыка разлома",
  ],
  swamp: [
    "Смоляные лужи и ядоцветы",
    "Вязкая грязь замедляет шаг",
    "Без света — отравление",
    "Болотные пиявки",
  ],
  peaks: [
    "Призма и иней в расщелинах",
    "Ветер сбивает с ног",
    "Ледяные духи над обрывом",
    "Скользкий лёд",
  ],
};

export function Codex() {
  const [tab, setTab] = useState<Tab>("biomes");
  return (
    <>
      <div className="layerTabs codexTabs">
        {TABS.map(([id, name, Icon]) => (
          <button
            key={id}
            type="button"
            className={tab === id ? "active" : ""}
            onClick={() => setTab(id)}
          >
            <Icon />
            <span>{name}</span>
          </button>
        ))}
      </div>
      {tab === "biomes" && (
        <div className="codexList">
          {LAYER_IDS.map((id) => {
            const info = LAYER_INFO[id as Layer];
            const links = PORTALS.filter((p) => p.layer === id);
            return (
              <div key={id} className="codexItem">
                <div className="itemHead">
                  <i style={{ background: info.sky }} />
                  <strong>{layerTitle(id as Layer)}</strong>
                  <em>{info.subtitle}</em>
                  {id === "rift" && (
                    <span className="badge">
                      <Sparkles /> Иное измерение
                    </span>
                  )}
                </div>
                <small>{info.lore}</small>
                <div className="costRow">
                  {links.map((p) => (
                    <span key={p.id} className="portalLink">
                      <Layers /> {p.label} → {layerTitle(p.to)}
                    </span>
                  ))}
                  {links.length === 0 && <span>Нет переходов</span>}
                </div>
                <div className="costRow">
                  {BIOME_ITEMS[id as Layer].map((t) => (
                    <span key={t} className="codexChip">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
          <div className="codexItem">
            <div className="itemHead">
              <i style={{ background: "#5ff2d0" }} />
              <strong>Тайна Титанов</strong>
              <em>Цель путешествия</em>
            </div>
            <small>
              Победите стража чащи, постройте укрытие, спуститесь в пещеру Эха,
              поднимитесь по этажам Башни Хранителей, одолейте Каменного стража,
              пробудите портал в Сумеречный разлом и сразите Владыку разлома.
            </small>
          </div>
        </div>
      )}
      {tab === "secrets" && (
        <div className="codexList">
          {[
            ...PUZZLES.map((p) => [p.name, `Три жаровни, зажигаются по порядку. Награда: ${p.text}.`]),
            ["Огонь Титанов", "Раскройте все жаровни: удар +5."],
            ["Тайники", "Три невидимых клада на острове. Руна Титанов отмечает их на карте."],
            ...TROPHIES.map((t) => [t.name, `Награда за босса: ${t.desc}.`]),
          ].map(([name, text]) => (
            <div key={name} className="journalItem">
              <strong>{name}</strong>
              <small>{text}</small>
            </div>
          ))}
        </div>
      )}
      {tab === "bestiary" && (
        <div className="codexList">
          {FOE_KINDS.map((kind) => {
            const info = FOE_INFO[kind];
            const layers = Array.from(
              new Set<string>(
                kind === "guardian"
                  ? ["surface"]
                  : FOE_SPAWNS.filter((s) => s.kind === kind).map(
                      (s) => s.layer,
                    ),
              ),
            );
            return (
              <div key={kind} className="codexItem">
                <div className="itemHead">
                  <Skull />
                  <strong>{info.name}</strong>
                  <em>{BEHAVIOR[info.behavior]}</em>
                </div>
                <small>{info.lore}</small>
                <div className="costRow">
                  <span>HP {info.hp}</span>
                  <span>
                    Урон {info.dmg}
                    {info.hardDmg !== info.dmg
                      ? ` / ${info.hardDmg} (суровая)`
                      : ""}
                  </span>
                  <span>Скорость {info.speed}</span>
                  <span>
                    <Footprints />{" "}
                    {layers
                      .map((l) => LAYER_INFO[l as Layer].name)
                      .join(", ")}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {tab === "recipes" && (
        <div className="codexList">
          {RECIPES.map((r) => (
            <div key={r.id} className="codexItem">
              <div className="itemHead">
                {r.id === "axe" ? (
                  <Swords />
                ) : r.id === "elixir" ? (
                  <FlaskConical />
                ) : (
                  <Shield />
                )}
                <strong>{r.name}</strong>
                <em>{r.once ? "Создаётся один раз" : "Многоразовый"}</em>
              </div>
              <small>{r.desc}</small>
              <div className="costRow">
                {Object.entries(r.cost).map(([k, n]) => (
                  <span key={k} className="codexChip">
                    <i
                      className="dot"
                      style={{ background: RES_INFO[k as ResKey].color }}
                    />
                    {RES_INFO[k as ResKey].name} × {n}
                  </span>
                ))}
              </div>
            </div>
          ))}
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
    </>
  );
}
