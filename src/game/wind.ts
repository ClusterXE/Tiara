const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Long calm spells alternate with gusty weather systems. */
export const windSpell = (time: number) => {
  const wave =
    Math.sin(time * 0.037 + 0.6) * 1.4 +
    Math.sin(time * 0.011 + 2.1) * 0.35 +
    0.22;
  const flutter = 0.84 + 0.16 * Math.sin(time * 0.73 + 1.1) * Math.sin(time * 0.29);
  return clamp01(clamp01(wave) * flutter);
};

/** 0 where the air is still: several drifting, overlapping wind patches. */
export const windPatch = (t: number, x: number, z: number) => {
  const a = Math.sin(x * 0.035 + z * 0.022 + t * 0.11);
  const b = Math.sin(x * 0.071 - z * 0.043 - t * 0.19 + 1.7);
  const c = Math.sin(x * 0.019 + z * 0.031 + t * 0.067 + 0.6);
  const raw = a * 0.45 + b * 0.35 + c * 0.2;
  const patch = Math.max(0, raw * 1.05 + 0.32);
  // Gust fronts roll through an otherwise patchy field.
  const gust = 0.72 + 0.28 * Math.sin(x * 0.11 - z * 0.07 - t * 0.37);
  return clamp01(patch * gust);
};

/** Local wind direction curls around terrain and weather systems. */
const windAngle = (time: number, x: number, z: number) =>
  0.7 * Math.sin(time * 0.041 + x * 0.004) +
  0.42 * Math.sin(time * 0.013 - z * 0.005 + 1.1) +
  0.35 * Math.sin(x * 0.017 + z * 0.013 + time * 0.027);

let spellTime = Number.NaN;
let spellValue = 0;
const spellAt = (time: number) => {
  if (time !== spellTime) {
    spellTime = time;
    spellValue = windSpell(time);
  }
  return spellValue;
};

export type WindSample = { x: number; z: number; strength: number };

export function windAtInto(time: number, x: number, z: number, out: WindSample) {
  const spell = spellAt(time);
  const angle = windAngle(time, x, z);
  const strength = clamp01(spell * windPatch(time, x, z));
  out.x = Math.cos(angle) * strength;
  out.z = Math.sin(angle) * strength;
  out.strength = strength;
  return out;
}

/** Atmospheric wind without the local patch mask; used by spatial shaders. */
export function windBase(time: number, x = 0, z = 0) {
  const angle = windAngle(time, x, z);
  const strength = spellAt(time);
  return { x: Math.cos(angle) * strength, z: Math.sin(angle) * strength, strength };
}

export function windAt(time: number, x = 0, z = 0) {
  return windAtInto(time, x, z, { x: 0, z: 0, strength: 0 });
}

/**
 * Precomputed per-instance spatial phases. All time-dependent phases are
 * evaluated once per frame in windClock(), turning ~9 trig calls per plant
 * into 2. Results match windAt() to floating-point precision.
 */
export const WIND_BASIS_SIZE = 14;

export function windBasis(x: number, z: number, out: Float64Array, offset = 0) {
  const a = x * 0.035 + z * 0.022;
  const b = x * 0.071 - z * 0.043 + 1.7;
  const c = x * 0.019 + z * 0.031 + 0.6;
  const g = x * 0.11 - z * 0.07;
  const a1 = x * 0.004;
  const a2 = -z * 0.005 + 1.1;
  const a3 = x * 0.017 + z * 0.013;
  out[offset] = Math.sin(a);
  out[offset + 1] = Math.cos(a);
  out[offset + 2] = Math.sin(b);
  out[offset + 3] = Math.cos(b);
  out[offset + 4] = Math.sin(c);
  out[offset + 5] = Math.cos(c);
  out[offset + 6] = Math.sin(g);
  out[offset + 7] = Math.cos(g);
  out[offset + 8] = Math.sin(a1);
  out[offset + 9] = Math.cos(a1);
  out[offset + 10] = Math.sin(a2);
  out[offset + 11] = Math.cos(a2);
  out[offset + 12] = Math.sin(a3);
  out[offset + 13] = Math.cos(a3);
  return out;
}

/** Shared frame phases, stored as [cos/sin pairs..., windSpell]. */
export function windClock(time: number, out: Float64Array) {
  const w1 = time * 0.11;
  const w2 = time * 0.19;
  const w3 = time * 0.067;
  const wg = time * 0.37;
  const w4 = time * 0.041;
  const w5 = time * 0.013;
  const w6 = time * 0.027;
  out[0] = Math.cos(w1);
  out[1] = Math.sin(w1);
  out[2] = Math.cos(w2);
  out[3] = Math.sin(w2);
  out[4] = Math.cos(w3);
  out[5] = Math.sin(w3);
  out[6] = Math.cos(wg);
  out[7] = Math.sin(wg);
  out[8] = Math.cos(w4);
  out[9] = Math.sin(w4);
  out[10] = Math.cos(w5);
  out[11] = Math.sin(w5);
  out[12] = Math.cos(w6);
  out[13] = Math.sin(w6);
  out[14] = windSpell(time);
  return out;
}

export function windPrepared(
  clock: Float64Array,
  basis: Float64Array,
  offset: number,
  out: WindSample,
) {
  const a = basis[offset] * clock[0] + basis[offset + 1] * clock[1];
  const b = basis[offset + 2] * clock[2] - basis[offset + 3] * clock[3];
  const c = basis[offset + 4] * clock[4] + basis[offset + 5] * clock[5];
  const raw = a * 0.45 + b * 0.35 + c * 0.2;
  const patch = Math.max(0, raw * 1.05 + 0.32);
  const gust = 0.72 + 0.28 * (basis[offset + 6] * clock[6] - basis[offset + 7] * clock[7]);
  const strength = clamp01(clock[14] * clamp01(patch * gust));
  const angle =
    0.7 * (basis[offset + 8] * clock[8] + basis[offset + 9] * clock[9]) +
    0.42 * (basis[offset + 10] * clock[10] + basis[offset + 11] * clock[11]) +
    0.35 * (basis[offset + 12] * clock[12] + basis[offset + 13] * clock[13]);
  out.x = Math.cos(angle) * strength;
  out.z = Math.sin(angle) * strength;
  out.strength = strength;
  return out;
}