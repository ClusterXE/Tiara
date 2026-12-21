"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import {
  Swords,
  Play,
  FolderOpen,
  BookOpen,
  Settings,
  Feather,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  X,
  Check,
  Dices,
  ArrowLeft,
  ChevronRight,
  Sparkles,
  Shield,
  Layers,
} from "lucide-react";
import { Game, start, colors, cloakNames } from "@/game/model";
import { load, localGames } from "@/game/storage";
import { sound } from "@/game/audio";
import { Codex } from "./codex";
import { HeroBust, SaveCard, WorldPreview } from "./menuBits";

const PlayGame = dynamic(() => import("./play"), {
  ssr: false,
  loading: () => <div className="loading">Загрузка острова…</div>,
});

type Panel = "hero" | "world" | "load" | "settings" | "about" | "codex" | null;

function roll() {
  return String(Math.floor(Math.random() * 900000 + 100000));
}

const NAMES = ["Эйра", "Лиора", "Кассиан", "Тарен", "Мирелла", "Орфей"];

function Brand() {
  return (
    <header>
      <svg
        className="crest"
        viewBox="0 0 260 80"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        aria-hidden="true"
      >
        <defs>
          <g id="wing">
            <path d="M127 74Q94 50 12 39Q86 43 112 55L79 22L116 44L100 12L122 34" />
            <path
              d="M112 63Q80 51 38 51Q76 48 97 54M114 66L93 63L103 61M120 58L89 32L114 48"
              fill="currentColor"
            />
            <path
              d="M63 26l3 5-3 5-3-5zM76 14l1 2-1 2-1-2zM48 35l1 1-1 1-1-1z"
              fill="currentColor"
            />
          </g>
        </defs>
        <use href="#wing" />
        <use href="#wing" transform="translate(260) scale(-1 1)" />
        <path d="M130 2L137 25L150 39L130 70L110 39L123 25Z" />
        <path
          fill="currentColor"
          d="M130 14L135 34L143 39L135 43L130 60L125 43L117 39L125 34Z"
        />
        <path fill="#fff6cf" d="M130 26L133 38L130 49L127 38Z" />
      </svg>
      <h1>Tiara</h1>
      <div className="rule">
        <i />
        <b />
        <i />
      </div>
    </header>
  );
}

export default function Page() {
  const [panel, P] = useState<Panel>(null),
    [games, G] = useState<Game[]>([]),
    [game, launch] = useState<Game | null>(null),
    [name, N] = useState("Эйра"),
    [cloak, C] = useState(0),
    [seed, S] = useState(""),
    [hard, H] = useState(false),
    [big, B] = useState(false),
    [quality, Q] = useState(0),
    [soundOn, A] = useState(false),
    [musicVol, MV] = useState(0.42),
    [sfxVol, SV] = useState(0.7),
    [full, F] = useState(false),
    [error, E] = useState("");
  const menuRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let alive = true;
    const fs = () => F(!!document.fullscreenElement);
    const keys = (e: KeyboardEvent) => {
      if (e.key === "Escape") P(null);
    };
    document.addEventListener("fullscreenchange", fs);
    window.addEventListener("keydown", keys);
    queueMicrotask(() => {
      if (!alive) return;
      try {
        Q(Number(localStorage.getItem("quality")) || 0);
        for (const bus of ["music", "sfx"] as const) {
          const raw = localStorage.getItem(`tiara-vol-${bus}`);
          if (raw === null) continue;
          const v = Math.max(0, Math.min(1, Number(raw) || 0));
          if (bus === "music") MV(v);
          else SV(v);
          sound.setVolume(bus, v);
        }
        G(localGames());
      } catch (e) {
        console.error(e);
        E("Ошибка локального хранилища");
      }
    });
    load()
      .then((list) => {
        if (alive) G(list);
      })
      .catch((e) => {
        console.error(e);
        if (alive) E("Сервер недоступен • локальный режим");
      });
    return () => {
      alive = false;
      document.removeEventListener("fullscreenchange", fs);
      window.removeEventListener("keydown", keys);
    };
  }, [game]);

  useEffect(() => {
    const el = menuRef.current;
    if (!el) return;
    const move = (e: PointerEvent) => {
      el.style.setProperty(
        "--mx",
        (e.clientX / window.innerWidth - 0.5).toFixed(3),
      );
      el.style.setProperty(
        "--my",
        (e.clientY / window.innerHeight - 0.5).toFixed(3),
      );
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, [game]);

  function music() {
    sound.unlock();
    const muted = !soundOn;
    sound.setMuted(muted);
    sound.setTheme("menu");
    A(muted);
    sound.play("ui");
  }

  function volume(bus: "music" | "sfx", value: number) {
    sound.unlock();
    if (bus === "music") {
      MV(value);
      sound.setVolume("music", value);
    } else {
      SV(value);
      sound.setVolume("sfx", value);
    }
    try {
      localStorage.setItem(`tiara-vol-${bus}`, String(value));
    } catch (e) {
      console.error(e);
    }
  }

  function open(p: Panel) {
    if (p === "hero") S(roll());
    P(p);
  }

  const toggle = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch (e) {
      console.error(e);
      E("Полный экран недоступен");
    }
  };

  function clearLocal() {
    try {
      localStorage.removeItem("tiara-v1");
      G(localGames());
      E("Локальные сохранения очищены");
    } catch (e) {
      console.error(e);
      E("Не удалось очистить локальное хранилище");
    }
  }

  function begin() {
    if (!seed.trim() || !name.trim()) return;
    sound.unlock();
    sound.play("ui");
    const next = start(name.trim(), cloak, seed.trim(), hard, big);
    P(null);
    launch(next);
  }

  function loadGame(g: Game) {
    sound.unlock();
    sound.play("ui");
    P(null);
    launch(structuredClone(g));
  }

  if (game)
    return (
      <PlayGame game={game} quality={quality} quit={() => launch(null)} />
    );

  const entries: {
    label: string;
    Icon: typeof Swords;
    primary?: boolean;
    hot?: boolean;
    onClick: () => void;
  }[] = [
    {
      label: "Новая игра",
      Icon: Swords,
      primary: true,
      onClick: () => open("hero"),
    },
    ...(games.length
      ? [
          {
            label: "Продолжить",
            Icon: Play,
            hot: true,
            onClick: () => {
              if (games[0]) loadGame(games[0]);
            },
          },
        ]
      : []),
    { label: "Загрузить игру", Icon: FolderOpen, onClick: () => P("load") },
    { label: "Кодекс мира", Icon: BookOpen, onClick: () => P("codex") },
    { label: "Настройки", Icon: Settings, onClick: () => P("settings") },
    { label: "Об игре", Icon: Feather, onClick: () => P("about") },
  ];

  return (
    <main className="menu" ref={menuRef}>
      <div className="scene" aria-hidden="true">
        <div className="fog fogA" />
        <div className="fog fogB" />
        <div className="runeRing">
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className="shards">
          {Array.from({ length: 10 }, (_, i) => (
            <i key={i} style={{ "--i": i } as CSSProperties} />
          ))}
        </div>
      </div>
      <div className="dust" aria-hidden="true">
        {Array.from({ length: 36 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 37) % 98) + "%",
              bottom: ((i * i * 31) % 57) + "%",
              animationDelay: -i * 1.72 + "s",
            }}
          />
        ))}
      </div>
      <section className="stack">
        <Brand />
        <nav>
          {entries.map(({ label, Icon, primary, hot, onClick }) => (
            <button
              className={
                "menuBtn" + (primary ? " gold" : hot ? " hot" : "")
              }
              onClick={onClick}
              key={label}
            >
              <Icon />
              {label}
              <span />
            </button>
          ))}
        </nav>
        <p className="menuMeta">
          <span>
            <Layers /> 7 слоёв мира
          </span>
          <span>
            <Shield /> 11 видов врагов
          </span>
          <span>
            <Sparkles /> 3 этапа стройки
          </span>
        </p>
      </section>
      <footer>
        <small>
          <i /> v0.2.0 <em /> Острова тумана
        </small>
        <aside>
          <button
            aria-label={soundOn ? "Выключить звук" : "Включить звук"}
            onClick={music}
          >
            {soundOn ? <Volume2 /> : <VolumeX />}
          </button>
          <button
            aria-label={full ? "Выйти из полного экрана" : "Полный экран"}
            onClick={toggle}
          >
            {full ? <Minimize /> : <Maximize />}
          </button>
        </aside>
      </footer>
      {error && (
        <div className="error" onClick={() => E("")}>
          {error}
        </div>
      )}
      {panel && (
        <div
          className="shade"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) P(null);
          }}
        >
          <article
            role="dialog"
            aria-modal="true"
            className={
              "menuPanel" +
              (panel === "load" || panel === "codex" ? " wide" : "")
            }
          >
            <button
              className="close"
              aria-label="Закрыть"
              onClick={() => P(null)}
            >
              <X />
            </button>

            {panel === "hero" && (
              <>
                <h2>Ваш персонаж</h2>
                <div className="heroRow">
                  <HeroBust color={colors[cloak]} />
                  <div className="heroInfo">
                    <strong>{name.trim() || "Безымянный герой"}</strong>
                    <small>Плащ: {cloakNames[cloak]}</small>
                    <div className="miniStats">
                      <span>
                        Здоровье <b>100</b>
                      </span>
                      <span>
                        Выносливость <b>100</b>
                      </span>
                      <span>
                        Слоёв мира <b>5</b>
                      </span>
                    </div>
                  </div>
                </div>
                <label>
                  Имя героя
                  <div className="row">
                    <input
                      autoFocus
                      value={name}
                      maxLength={22}
                      onChange={(e) => N(e.target.value)}
                    />
                    <button
                      type="button"
                      className="iconBtn"
                      aria-label="Случайное имя"
                      onClick={() =>
                        N(NAMES[Math.floor(Math.random() * NAMES.length)])
                      }
                    >
                      <Dices />
                    </button>
                  </div>
                </label>
                <div className="fieldLabel">Цвет плаща</div>
                <div className="swatches">
                  {colors.map((c, i) => (
                    <button
                      type="button"
                      key={c}
                      className={"swatch" + (cloak === i ? " on" : "")}
                      style={{ background: c }}
                      aria-label={cloakNames[i]}
                      aria-pressed={cloak === i}
                      onClick={() => C(i)}
                    >
                      {cloak === i && <Check />}
                    </button>
                  ))}
                </div>
                <p className="hintLine">
                  Плащ определяет цвет героя в мире. После начала игры имя и
                  плащ сохраняются в летописи мира.
                </p>
                <button
                  className="gold"
                  disabled={!name.trim()}
                  onClick={() => P("world")}
                >
                  Создать мир <ChevronRight />
                </button>
              </>
            )}

            {panel === "world" && (
              <>
                <h2>Создание мира</h2>
                <div className="worldSummary">
                  <span>
                    <i style={{ background: colors[cloak] }} />
                    {name.trim() || "Герой"} · плащ «{cloakNames[cloak]}»
                  </span>
                  <button type="button" onClick={() => P("hero")}>
                    Изменить
                  </button>
                </div>
                <label>
                  Зерно мира
                  <div className="row">
                    <input
                      autoFocus
                      value={seed}
                      maxLength={32}
                      onChange={(e) => S(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && seed.trim()) begin();
                      }}
                    />
                    <button
                      type="button"
                      className="iconBtn"
                      aria-label="Случайное зерно"
                      onClick={() => S(roll())}
                    >
                      <Dices />
                    </button>
                  </div>
                </label>
                <div className="fieldLabel">Размер острова</div>
                <div className="toggleRow">
                  <button
                    type="button"
                    className={"toggleCard" + (!big ? " on" : "")}
                    aria-pressed={!big}
                    onClick={() => B(false)}
                  >
                    <strong>Малый остров</strong>
                    <small>Уютная чаща · радиус 18</small>
                  </button>
                  <button
                    type="button"
                    className={"toggleCard" + (big ? " on" : "")}
                    aria-pressed={big}
                    onClick={() => B(true)}
                  >
                    <strong>Большой остров</strong>
                    <small>Просторные земли · радиус 28</small>
                  </button>
                </div>
                <div className="fieldLabel">Сложность</div>
                <div className="toggleRow">
                  <button
                    type="button"
                    className={"toggleCard" + (!hard ? " on" : "")}
                    aria-pressed={!hard}
                    onClick={() => H(false)}
                  >
                    <strong>Обычная</strong>
                    <small>Размеренный поход</small>
                  </button>
                  <button
                    type="button"
                    className={"toggleCard" + (hard ? " on" : "")}
                    aria-pressed={hard}
                    onClick={() => H(true)}
                  >
                    <strong>Суровая</strong>
                    <small>Враги бьют вдвое сильнее</small>
                  </button>
                </div>
                <WorldPreview
                  name={name}
                  cloak={cloak}
                  seed={seed}
                  hard={hard}
                  big={big}
                />
                <button className="gold" disabled={!seed.trim()} onClick={begin}>
                  Начать игру
                </button>
                <button type="button" onClick={() => P("hero")}>
                  <ArrowLeft /> К персонажу
                </button>
              </>
            )}

            {panel === "load" && (
              <>
                <h2>Сохранения</h2>
                {games.length ? (
                  <>
                    <p className="hintLine">
                      Выберите мир, чтобы продолжить путешествие. Найдено
                      миров: {games.length}.
                    </p>
                    <div className="saveList">
                      {games.map((g) => (
                        <SaveCard
                          key={g.id}
                          g={g}
                          onOpen={() => loadGame(g)}
                        />
                      ))}
                    </div>
                  </>
                ) : (
                  <>
                    <p>
                      Сохранений пока нет. Начните путешествие, чтобы создать
                      первый мир.
                    </p>
                    <button className="gold" onClick={() => open("hero")}>
                      Создать первый мир
                    </button>
                  </>
                )}
              </>
            )}

            {panel === "settings" && (
              <>
                <h2>Настройки</h2>
                <label>
                  Качество графики
                  <select
                    value={quality}
                    onChange={(e) => {
                      const v = +e.target.value;
                      Q(v);
                      try {
                        localStorage.setItem("quality", String(v));
                      } catch (err) {
                        console.error(err);
                      }
                    }}
                  >
                    {["Авто", "Низкое", "Среднее", "Высокое", "Ультра"].map(
                      (q, i) => (
                        <option value={i} key={q}>
                          {q}
                        </option>
                      ),
                    )}
                  </select>
                </label>
                <p className="hintLine">
                  «Авто» подбирает разрешение рендера под частоту кадров и при
                  просадке снижает масштаб.
                </p>
                <label className="volRow">
                  Громкость музыки
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(musicVol * 100)}
                    onChange={(e) => volume("music", +e.target.value / 100)}
                  />
                  <b>{Math.round(musicVol * 100)}%</b>
                </label>
                <label className="volRow">
                  Громкость звуков
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(sfxVol * 100)}
                    onChange={(e) => volume("sfx", +e.target.value / 100)}
                  />
                  <b>{Math.round(sfxVol * 100)}%</b>
                </label>
                <button type="button" onClick={music}>
                  Музыка: {soundOn ? "вкл" : "выкл"}
                </button>
                <button type="button" onClick={toggle}>
                  {full ? "Оконный режим" : "Полный экран"}
                </button>
                <button type="button" onClick={clearLocal}>
                  Очистить локальные сохранения
                </button>
                <p className="hintLine">
                  Серверные сохранения останутся доступны в разделе «Загрузить
                  игру».
                </p>
                <button className="gold" onClick={() => P(null)}>
                  Готово
                </button>
              </>
            )}

            {panel === "about" && (
              <>
                <h2>Об игре</h2>
                <p>
                  Tiara — приключение на островах тумана. Соберите древесину и
                  камень, создайте топор, постройте дом в три этапа, одолейте
                  стража чащи и откройте путь в пещеру Эха, Башню Хранителей и
                  Сумеречный разлом.
                </p>
                <div className="aboutGrid">
                  <div>
                    <strong>7 слоёв мира</strong>
                    <small>
                      остров, пещера, башня, разлом, болото и пики
                    </small>
                  </div>
                  <div>
                    <strong>11 видов врагов</strong>
                    <small>
                      от вепрей и пиявок до Каменного стража и Владыки разлома
                    </small>
                  </div>
                  <div>
                    <strong>20 видов объектов</strong>
                    <small>
                      деревья, руда, смола, ядоцветы, призма, сундуки и обелиски
                    </small>
                  </div>
                  <div>
                    <strong>Ремесло и стройка</strong>
                    <small>
                      топор, кирка, клинок, факел, эликсир и дом из трёх этапов
                    </small>
                  </div>
                </div>
                <h3>Управление</h3>
                <p>
                  WASD — движение с инерцией · Shift — бег
                  <br />
                  E — сбор · C — топор · B — стройка · F — портал · Q — эликсир
                  <br />
                  Пробел — удар · V — рывок · G — блок и парир · R — тяжёлый
                  удар
                  <br />I — сумка · H — стройка · J — журнал · M — карта · Esc
                  — пауза
                  <br />
                  F3 — метрики · Ё — консоль разработчика
                </p>
                <div className="row">
                  <button
                    type="button"
                    className="gold"
                    onClick={() => P("codex")}
                  >
                    Открыть кодекс мира
                  </button>
                  <button type="button" onClick={() => P(null)}>
                    Назад
                  </button>
                </div>
              </>
            )}

            {panel === "codex" && (
              <>
                <h2>
                  <BookOpen /> Кодекс мира
                </h2>
                <Codex />
                <button className="gold" onClick={() => P(null)}>
                  Назад
                </button>
              </>
            )}
          </article>
        </div>
      )}
    </main>
  );
}
