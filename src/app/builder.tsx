"use client";
import { useEffect, useState, type PointerEvent } from "react";
import type { Game, Point, StructureKind } from "@/game/model";
import { STRUCTURE_INFO, canPlace, demolishStructure, pieceAt, placeStructure } from "@/game/structures";
import type { createView } from "@/game/view";

const KINDS: StructureKind[] = ["floor", "wall", "door", "roof", "workbench", "campfire", "chest", "bed", "torch"];
type View = Awaited<ReturnType<typeof createView>>;

export function Builder({ g, view, onClose }: { g: Game; view: View; onClose: () => void }) {
  const [kind, setKind] = useState<StructureKind>("floor");
  const [rot, setRot] = useState(0);
  const [note, setNote] = useState("ЛКМ: поставить · ПКМ: разобрать · колесо: повернуть · Esc: выйти");
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation();
      onClose();
    };
    window.addEventListener("keydown", esc, true);
    return () => {
      window.removeEventListener("keydown", esc, true);
      view.preview(g, null, false);
    };
  }, [g, view, onClose]);
  const target = (e: PointerEvent | React.MouseEvent): Point | null => {
    const r = e.currentTarget.getBoundingClientRect();
    return view.pick(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
  };
  return (
    <>
      <div
        className="buildLayer"
        onPointerMove={(e) => {
          const p = target(e);
          if (!p) return;
          view.preview(g, pieceAt(kind, p.x, p.z, rot), !canPlace(g, kind, p.x, p.z, rot));
        }}
        onWheel={(e) => setRot((r) => (r + (e.deltaY > 0 ? 1 : 3)) % 4)}
        onClick={(e) => {
          const p = target(e);
          if (p) setNote(placeStructure(g, kind, p.x, p.z, rot));
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          const p = target(e);
          if (!p) return;
          const d = (i: number) => Math.hypot(g.structures[i].x - p.x, g.structures[i].z - p.z);
          const i = g.structures.map((_, n) => n).sort((a, b) => d(a) - d(b))[0];
          if (i !== undefined && d(i) < 1.5) setNote(demolishStructure(g, i));
        }}
      />
      <div className="buildBar">
        <p>{note}</p>
        {KINDS.map((k) => (
          <button key={k} type="button" className={k === kind ? "hot" : undefined} onClick={() => setKind(k)}>
            {STRUCTURE_INFO[k].name}
            <small>
              {Object.entries(STRUCTURE_INFO[k].cost).map(([r, n]) => `${{ wood: "дер.", stone: "кам.", fiber: "вол." }[r] ?? r} ${n}`).join(" ")}
            </small>
          </button>
        ))}
        <button type="button" onClick={() => setRot((r) => (r + 1) % 4)}>Повернуть</button>
        <button type="button" onClick={onClose}>Убрать молот</button>
      </div>
    </>
  );
}
