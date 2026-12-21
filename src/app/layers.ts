import { LAYER_INFO, type Layer } from "@/game/model";

export function layerTitle(id: Layer) {
  if (id === "tower1") return "Башня Хранителей · 1 этаж";
  if (id === "tower2") return "Башня Хранителей · 2 этаж";
  return LAYER_INFO[id].name;
}
