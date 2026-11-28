// Builds the island: a lens of loam and slate floating in the void, its ragged underside pinned by
// rootrock, brambles on top, amber and surplus girders buried inside, and five keelstones hanging in
// the sky at rising heights. Everything is placed from the seed, so the world is the same each run.

import { ANCHOR, WORLD } from '../config.js';
import { createNoise, createRandom } from '../random.js';
import { AMBER, BRAMBLE, GIRDER, KEEL, LOAM, ROOT, SLATE } from '../blocks/catalog.js';
import { createGrid, setCell } from './grid.js';

/** The five sky keelstones, lowest first: the tower to each one is taller than the last. */
export const KEELSTONE_SPOTS = [
  { x: 22, y: 26, name: 'the low keel' },
  { x: 34, y: 22, name: 'the leaning keel' },
  { x: 46, y: 18, name: 'the middle keel' },
  { x: 58, y: 14, name: 'the high keel' },
  { x: 70, y: 10, name: 'the crown keel' },
];

const EDGE = 4;

/** The island's soil top and its ragged underside at a column, or null where the island has ended. */
function columnShape(noiseTop, noiseBottom, x) {
  const half = WORLD.width / 2 - EDGE;
  const u = (x - WORLD.width / 2) / half;
  if (Math.abs(u) > 1) return null;
  const top = Math.round(WORLD.surface + 5.4 * u * u + noiseTop(x * 0.33) * 1.1);
  const bottom = Math.round(WORLD.floor - 6.8 * u * u + noiseBottom(x * 0.21 + 40) * 1.5);
  if (bottom - top < 2) return null;
  return { top, bottom };
}

/** The first solid cell of a column from the sky down, or WORLD.height if the column is empty. */
export function surfaceAt(grid, x) {
  for (let y = 0; y < grid.height; y += 1) if (grid.cells[y * grid.width + x] !== 0) return y;
  return grid.height;
}

/**
 * The first cell of a column that can carry a building: brambles are plants, not ground, and they
 * give way under the first heavy block, so a tower starts below them.
 */
export function groundAt(grid, x) {
  for (let y = 0; y < grid.height; y += 1) {
    const id = grid.cells[y * grid.width + x];
    // Plants and the keelstones hanging in the sky are not ground: the island is what is left.
    if (id !== 0 && id !== BRAMBLE && id !== KEEL) return y;
  }
  return grid.height;
}

export function generateWorld(seed) {
  const rng = createRandom(seed);
  const noiseTop = createNoise(seed ^ 0x51ed);
  const noiseBottom = createNoise(seed ^ 0x2c9a);
  const grid = createGrid(WORLD.width, WORLD.height);
  const shapes = new Map();
  const keelstones = [];

  for (let x = EDGE; x < WORLD.width - EDGE; x += 1) {
    const shape = columnShape(noiseTop, noiseBottom, x);
    if (shape === null) continue;
    shapes.set(x, shape);
    for (let y = shape.top; y <= shape.bottom; y += 1) {
      let id = SLATE;
      if (y <= shape.top + 1) id = LOAM;
      if (y >= shape.bottom) id = ROOT;
      setCell(grid, x, y, id, Math.floor(rng() * 4));
    }
  }

  // The anchor plaza: the island's one flat shelf, swept clear for the sky anchor and the keelwright.
  const plaza = ANCHOR.x;
  for (let x = plaza - 4; x <= plaza + 4; x += 1) {
    const shape = shapes.get(x);
    if (!shape) continue;
    for (let y = shape.top; y < WORLD.surface; y += 1) setCell(grid, x, y, 0);
    for (let y = WORLD.surface; y <= shape.bottom; y += 1) {
      setCell(grid, x, y, y <= WORLD.surface + 1 ? LOAM : y >= shape.bottom ? ROOT : SLATE, 0);
    }
  }

  // Bramble tufts: the island's own crop, the only timber on it before the anchor starts forging.
  for (let x = EDGE + 2; x < WORLD.width - EDGE - 2; x += 3) {
    if (rng() > 0.42 || Math.abs(x - plaza) < 6) continue;
    const top = surfaceAt(grid, x);
    if (top <= 0 || top >= grid.height) continue;
    const height = rng() < 0.3 ? 2 : 1;
    for (let i = 1; i <= height; i += 1) setCell(grid, x, top - i, BRAMBLE, Math.floor(rng() * 4));
  }

  // Buried amber: the island's one bonus, and a gamble, since the gloam climbs from below.
  for (let i = 0; i < 8; i += 1) {
    const x = EDGE + 4 + Math.floor(rng() * (WORLD.width - EDGE * 2 - 8));
    const shape = shapes.get(x);
    if (!shape) continue;
    const y = shape.top + 7 + Math.floor(rng() * Math.max(1, shape.bottom - shape.top - 10));
    setCell(grid, x, y, AMBER, Math.floor(rng() * 4));
    if (rng() < 0.6) setCell(grid, x + 1, y, AMBER, Math.floor(rng() * 4));
    if (rng() < 0.35) setCell(grid, x, y - 1, AMBER, Math.floor(rng() * 4));
  }

  // Spare girders in the rock: scavenged bracing for the first tower, before any delivery.
  for (let i = 0; i < 11; i += 1) {
    const x = EDGE + 4 + Math.floor(rng() * (WORLD.width - EDGE * 2 - 8));
    const shape = shapes.get(x);
    if (!shape) continue;
    const y = shape.top + 5 + Math.floor(rng() * Math.max(1, shape.bottom - shape.top - 8));
    setCell(grid, x, y, GIRDER, Math.floor(rng() * 4));
  }

  // The keelstones: two by two, hanging in open sky, each one the trophy of its own tower.
  for (const spot of KEELSTONE_SPOTS) {
    for (let dx = 0; dx < 2; dx += 1) {
      for (let dy = 0; dy < 2; dy += 1) setCell(grid, spot.x + dx, spot.y + dy, KEEL, dx + dy * 2);
    }
    keelstones.push({ ...spot, width: 2, height: 2, taken: false });
  }

  return {
    seed,
    grid,
    keelstones,
    spawn: { x: plaza + 0.5, y: WORLD.surface - 1.2 },
  };
}
