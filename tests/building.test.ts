import { expect, it } from "vitest";
import { snapshot, start, walkable } from "../src/game/model";
import { placeStructure } from "../src/game/structures";

it("walls block movement, an open door lets the hero through, and it survives a save", () => {
  const g = start("Эйра", 0, "433215", false, true);
  g.wood = 20;
  g.stone = 10;
  placeStructure(g, "floor", 2, 2);
  placeStructure(g, "wall", 2, 2, 0);
  placeStructure(g, "door", 2, 2, 2);
  expect(g.structures.map((s) => s.kind)).toEqual(["floor", "wall", "door"]);
  expect(walkable(g, 2, 1)).toBe(false);
  expect(walkable(g, 2, 3)).toBe(false);
  g.structures[2].open = true;
  expect(walkable(g, 2, 3)).toBe(true);
  expect(snapshot.parse(JSON.parse(JSON.stringify(g)))).toEqual(g);
});
