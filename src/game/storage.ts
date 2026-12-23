import { Game } from "./model";
import { fromSave, toSave } from "./migrate";
const key = "tiara-v1";
export function localGames(): Game[] {
  const raw = JSON.parse(localStorage.getItem(key) || "[]") as unknown;
  if (!Array.isArray(raw)) return [];
  return raw.map(fromSave);
}
function merge(items: Game[]) {
  const games = [
    ...new Map(
      items.sort((a, b) => a.date - b.date).map((g) => [g.id, g]),
    ).values(),
  ]
    .reverse()
    .slice(0, 20);
  localStorage.setItem(key, JSON.stringify(games.map(toSave)));
  return games;
}
export async function load() {
  const res = await fetch("/api/saves", { cache: "no-store" });
  if (!res.ok) throw Error("HTTP " + res.status);
  const remote = (await res.json()) as unknown;
  return merge([
    ...(Array.isArray(remote) ? remote.map(fromSave) : []),
    ...localGames(),
  ]);
}
export async function save(g: Game) {
  g.date = Date.now();
  const body = JSON.stringify(toSave(g));
  let local = true;
  try {
    merge([...localGames(), g]);
  } catch (e) {
    console.error("[local save]", e);
    local = false;
  }
  try {
    const res = await fetch("/api/saves", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw Error("HTTP " + res.status);
    return local ? "Игра сохранена" : "Только серверная копия";
  } catch (e) {
    // Expected without a database: the local save already succeeded.
    console.warn("[remote save]", e);
    return local ? "Сохранено только на устройстве" : "Ошибка сохранения";
  }
}
