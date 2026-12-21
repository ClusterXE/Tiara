"use client";
import { useMemo } from "react";
import {
  Axe,
  Hammer,
  Shield,
  Swords,
  Check,
  Layers,
  Dices,
} from "lucide-react";
import {
  type Game,
  colors,
  goal,
  houseStage,
  start,
  island,
  FOE_INFO,
} from "@/game/model";
import { layerTitle } from "./layers";

export function HeroBust({
  color,
  size = 132,
}: {
  color: string;
  size?: number;
}) {
  return (
    <svg
      className="heroBust"
      width={size}
      height={size}
      viewBox="0 0 120 120"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="bustBg" cx="50%" cy="38%" r="70%">
          <stop offset="0%" stopColor="#3d616b" />
          <stop offset="100%" stopColor="#0b1820" />
        </radialGradient>
      </defs>
      <circle
        cx="60"
        cy="60"
        r="58"
        fill="url(#bustBg)"
        stroke="#d8b374"
        strokeWidth="2"
      />
      <circle
        cx="60"
        cy="60"
        r="51"
        fill="none"
        stroke="#d8b374"
        strokeOpacity="0.25"
      />
      <path
        d="M24 108 Q28 70 60 66 Q92 70 96 108 Z"
        fill={color}
        stroke="#0a141b"
        strokeWidth="2"
      />
      <path d="M60 66 L60 108" stroke="#00000033" strokeWidth="2" />
      <path
        d="M34 108 Q38 82 52 76 L60 92 L68 76 Q82 82 86 108 Z"
        fill="#2d3b45"
        stroke="#0a141b"
        strokeWidth="2"
      />
      <circle cx="60" cy="84" r="6" fill="#ffd166" stroke="#6b4a12" strokeWidth="1.5" />
      <path
        d="M38 62 Q36 26 60 22 Q84 26 82 62 Q72 70 60 70 Q48 70 38 62 Z"
        fill={color}
        stroke="#0a141b"
        strokeWidth="2"
      />
      <ellipse
        cx="60"
        cy="52"
        rx="15"
        ry="18"
        fill="#e7b189"
        stroke="#0a141b"
        strokeWidth="2"
      />
      <path
        d="M44 46 Q48 30 60 30 Q72 30 76 46 Q68 38 60 38 Q52 38 44 46 Z"
        fill="#4b2a20"
      />
      <circle cx="54" cy="53" r="2.2" fill="#20120b" />
      <circle cx="66" cy="53" r="2.2" fill="#20120b" />
      <path
        d="M55 62 Q60 65 65 62"
        stroke="#7c3d2c"
        strokeWidth="1.6"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CloakDots({ index }: { index: number }) {
  return (
    <span
      className="cloakDot"
      style={{ background: colors[index] ?? colors[0] }}
    />
  );
}

export function SaveCard({
  g,
  onOpen,
}: {
  g: Game;
  onOpen: () => void;
}) {
  const hs = houseStage(g);
  const golem = g.foes.find((f) => f.kind === "golem");
  const warden = g.foes.find((f) => f.kind === "warden");
  const boss = g.foes.find((f) => f.kind === "warden");
  const chips = [
    { ok: g.axe, label: "Топор", Icon: Axe },
    {
      ok: hs >= 3,
      label: hs > 0 ? `Дом ${hs}/3` : "Без дома",
      Icon: Hammer,
    },
    { ok: g.foe.hp <= 0, label: "Страж чащи", Icon: Shield },
    {
      ok: !golem || golem.hp <= 0,
      label: "Каменный страж",
      Icon: Swords,
    },
    {
      ok: !warden || warden.hp <= 0,
      label: boss ? FOE_INFO.warden.name : "Владыка разлома",
      Icon: Layers,
    },
  ];
  return (
    <button type="button" className="saveCard" onClick={onOpen}>
      <span className="saveTop">
        <span className="saveWho">
          <CloakDots index={g.cloak} />
          <strong>{g.name}</strong>
          <i className="chip">{layerTitle(g.layer)}</i>
        </span>
        <i className="chip dim">
          {g.hard ? "Суровая" : "Обычная"} ·{" "}
          {g.radius === 28 ? "Большой" : "Малый"}
        </i>
      </span>
      <span className="saveGoal">{goal(g)}</span>
      <span className="saveChips">
        {chips.map((c) => (
          <i key={c.label} className={c.ok ? "done" : ""}>
            {c.ok ? <Check /> : <c.Icon />}
            {c.label}
          </i>
        ))}
      </span>
      <span className="saveMeta">
        Семя {g.seed} · {Math.floor(g.time)} с ·{" "}
        {new Date(g.date).toLocaleString("ru-RU")}
      </span>
    </button>
  );
}

export function WorldPreview({
  name,
  cloak,
  seed,
  hard,
  big,
}: {
  name: string;
  cloak: number;
  seed: string;
  hard: boolean;
  big: boolean;
}) {
  const data = useMemo(() => {
    if (!seed.trim()) return null;
    const g = start(name.trim() || "Герой", cloak, seed.trim(), hard, big);
    const sites = island(g);
    const kinds = new Set(sites.map((s) => s.kind));
    return {
      sites: sites.length,
      kinds: kinds.size,
      chests: sites.filter((s) => s.kind === "chest").length,
      trees: sites.filter(
        (s) => s.kind === "tree" || s.kind === "pine" || s.kind === "birch",
      ).length,
      ore: sites.filter(
        (s) => s.kind === "ore" || s.kind === "crystal",
      ).length,
    };
  }, [name, cloak, seed, hard, big]);
  if (!data)
    return (
      <div className="worldPreview empty">
        <Dices />
        <span>Введите зерно мира, чтобы увидеть его характер</span>
      </div>
    );
  return (
    <div className="worldPreview">
      <div>
        <b>{data.sites}</b>
        <small>объектов на острове</small>
      </div>
      <div>
        <b>{data.trees}</b>
        <small>деревьев</small>
      </div>
      <div>
        <b>{data.kinds}</b>
        <small>видов ресурсов</small>
      </div>
      <div>
        <b>{data.ore + data.chests}</b>
        <small>руд и сундуков</small>
      </div>
      <div>
        <b>7</b>
        <small>слоёв мира</small>
      </div>
      <div>
        <b>11</b>
        <small>видов врагов</small>
      </div>
    </div>
  );
}
