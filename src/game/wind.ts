/** 0 where the air is still: wind lives in drifting patches. */
export const windPatch = (t: number, x: number, z: number) =>
  Math.max(0, Math.sin(x * 0.07 + t * 0.2) * Math.sin(z * 0.06 - t * 0.13));
export function windAt(time: number, x = 0, z = 0) {
  const angle = 0.7 * Math.sin(time * 0.041) + 0.4 * Math.sin(time * 0.013);
  // Long calm spells alternate with windy ones.
  const spell = Math.min(1, Math.max(0, Math.sin(time * 0.05) * 1.6 + 0.3));
  const strength = spell * windPatch(time, x, z);
  return { x: Math.cos(angle) * strength, z: Math.sin(angle) * strength, strength };
}
