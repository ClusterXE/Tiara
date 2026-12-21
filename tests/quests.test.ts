import { expect, it } from "vitest";
import { interact, snapshot, start } from "../src/game/model";
import { ENDING, QUESTS, questDone } from "../src/game/quests";

it("the quest chain runs in order up to the ending and survives a save", () => {
  const g = start("Эйра", 0, "433215", false, true);
  const visit = (i: number) => {
    const { layer, x, z } = QUESTS[i];
    Object.assign(g, { layer, x, z });
    return interact(g);
  };
  expect(visit(1)).toContain("Сначала помоги");
  Object.assign(g, { wood: 6, stone: 4 });
  visit(0);
  expect([g.wood, g.stone, g.bag.elixir]).toEqual([0, 0, 2]);
  Object.assign(g.bag, { iron: 4, crystal: 3 });
  visit(1);
  expect(visit(2)).toContain("Одолей");
  const warden = g.foes.find((f) => f.kind === "warden");
  if (warden) warden.hp = 0;
  expect(visit(2)).toContain(ENDING);
  expect(questDone(g, 2)).toBe(true);
  expect(snapshot.parse(JSON.parse(JSON.stringify(g)))).toEqual(g);
});
