import { z } from "zod";
import { snapshot, type Game } from "./model";

/**
 * Migration boundary for persisted saves. The original v1 `snapshot` stays
 * untouched (its tests pin its exact shape); the on-disk format advances to v2
 * while every new field in v1 has a `.default()` so ancient saves still parse.
 */
export const SAVE_VERSION = 2;
export const snapshotV2 = snapshot.extend({
  version: z.literal(SAVE_VERSION),
});
export type SaveV2 = z.infer<typeof snapshotV2>;

export function toSave(g: Game): SaveV2 {
  return { ...g, version: SAVE_VERSION };
}

/** Accepts legacy v1 and current v2 payloads, returns an in-memory Game. */
export function fromSave(raw: unknown): Game {
  const head = z
    .object({ version: z.number().int().optional() })
    .safeParse(raw);
  if (head.success && head.data.version === SAVE_VERSION) {
    const { version: _version, ...rest } = snapshotV2.parse(raw);
    void _version;
    return { ...rest, version: 1 };
  }
  return snapshot.parse(raw);
}
