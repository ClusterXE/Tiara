/** Smooth gusting wind: the direction drifts slowly, the strength comes in waves. */
export function windAt(time: number) {
  const angle = 0.7 * Math.sin(time * 0.041) + 0.4 * Math.sin(time * 0.013);
  const gust = Math.max(0, Math.sin(time * 0.37) * Math.sin(time * 0.11));
  const strength = 0.35 + 0.65 * gust;
  return { x: Math.cos(angle) * strength, z: Math.sin(angle) * strength, strength };
}
