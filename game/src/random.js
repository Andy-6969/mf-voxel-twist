// Seeded randomness: one small generator for the world, and a stable hash for texture noise, so a
// seed always paints the same island and the screenshots never drift.

/** mulberry32: a fast 32-bit generator seeded from an integer. */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A 0..1 hash of a tile cell, stable across frames: the speckle in every block texture. */
export function hash2d(x, y, seed = 1) {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** A smooth 1D value noise over x, made from a seeded table: the island's rolling top and bottom. */
export function createNoise(seed, size = 256) {
  const rng = createRandom(seed);
  const table = new Float32Array(size);
  for (let i = 0; i < size; i += 1) table[i] = rng() * 2 - 1;
  return function noise(x) {
    const i = Math.floor(x);
    const f = x - i;
    const a = table[((i % size) + size) % size];
    const b = table[(((i + 1) % size) + size) % size];
    const t = f * f * (3 - 2 * f);
    return a + (b - a) * t;
  };
}

/** Pick one item from `list` with the seeded generator. */
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length) % list.length];
}
