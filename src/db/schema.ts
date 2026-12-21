import { pgTable, uuid, jsonb, bigint } from "drizzle-orm/pg-core";
import type { SaveV2 } from "@/game/migrate";
export const saves = pgTable("tiara_saves", {
  owner: uuid().notNull(),
  id: uuid().primaryKey(),
  data: jsonb().$type<SaveV2>().notNull(),
  stamp: bigint({ mode: "number" }).notNull(),
});
