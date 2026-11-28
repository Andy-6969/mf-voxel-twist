// The twist, as arithmetic: every solid block carries the weight of the blocks stacked above it in
// its own column, and a block pressed between solid neighbours on both sides carries far more. Rows
// above an empty cell carry nothing, so a tower's bottom is where the weight gathers.
//
// A cell is connected when a path of solid cells joins it to the island's rootrock. Unconnected
// blocks are unsupported and fall. A connected cell with nothing solid under it leans on whatever it
// touches sideways: it still holds, but at a third of its bearing capacity, which is why one wide
// column can shoulder a tower and a one-wide needle cannot.

import { AIR, ROOT, blockOf, isSolidId } from '../blocks/catalog.js';
import { getCell } from '../world/grid.js';

/** The solver's scratch arrays: one entry per cell, reused every solve so nothing is allocated mid-game. */
export function createLoadField(grid) {
  const n = grid.width * grid.height;
  return {
    weight: new Float32Array(n),
    capacity: new Float32Array(n),
    ratio: new Float32Array(n),
    connected: new Uint8Array(n),
    crack: new Float32Array(n),
    timer: 0,
    solved: 0,
  };
}

/** Mark every solid cell joined to rootrock by a four-neighbour path. */
function markConnected(grid, field) {
  const { width, height, cells } = grid;
  const connected = field.connected;
  connected.fill(0);
  const queue = [];
  for (let i = 0; i < cells.length; i += 1) {
    if (cells[i] === ROOT) {
      connected[i] = 1;
      queue.push(i);
    }
  }
  let head = 0;
  while (head < queue.length) {
    const i = queue[head];
    head += 1;
    const x = i % width;
    const y = (i / width) | 0;
    if (x > 0) tryJoin(i - 1);
    if (x < width - 1) tryJoin(i + 1);
    if (y > 0) tryJoin(i - width);
    if (y < height - 1) tryJoin(i + width);

    function tryJoin(j) {
      if (connected[j] === 0 && isSolidId(cells[j])) {
        connected[j] = 1;
        queue.push(j);
      }
    }
  }
}

/**
 * Fill weight, capacity and ratio for the whole grid. Weight is the mass of everything solid above a
 * cell in its column, reset by any air gap. Capacity grows with the number of connected solid
 * neighbours (buttressing) and drops to a third when the cell has no solid ground beneath it.
 */
export function solveLoad(grid, field) {
  markConnected(grid, field);
  const { width, height, cells } = grid;
  field.weight.fill(0);
  field.capacity.fill(0);
  field.ratio.fill(0);
  for (let x = 0; x < width; x += 1) {
    let carried = 0;
    for (let y = 0; y < height; y += 1) {
      const i = y * width + x;
      const id = cells[i];
      if (id === AIR || !isSolidId(id) || field.connected[i] === 0) {
        carried = 0;
        continue;
      }
      const block = blockOf(id);
      carried += block.mass;
      field.weight[i] = carried;
      let braces = 0;
      if (x > 0 && field.connected[i - 1]) braces += 1;
      if (x < width - 1 && field.connected[i + 1]) braces += 1;
      const below = y < height - 1 ? field.connected[i + width] : 0;
      const footing = below ? 1 : 0.34;
      field.capacity[i] = block.capacity * (1 + braces * 0.95) * footing;
      field.ratio[i] = block.capacity === Infinity ? 0 : field.weight[i] / field.capacity[i];
    }
  }
  field.solved += 1;
}

/**
 * Advance the crack timers that turn an overloaded block into a collapse. Solves the field a few times
 * a second rather than every frame, then returns the cells that gave way this step, each with the
 * overload ratio it broke at, so the caller can crumble them, throw debris and take the score down.
 */
export function stepLoad(grid, field, dt) {
  field.timer -= dt;
  if (field.timer <= 0) {
    solveLoad(grid, field);
    field.timer = 0.18;
  }
  const broken = [];
  const { cells } = grid;
  for (let i = 0; i < cells.length; i += 1) {
    const id = cells[i];
    if (id === AIR || !isSolidId(id) || blockOf(id).floating) {
      field.crack[i] = 0;
      continue;
    }
    const ratio = field.ratio[i];
    if (ratio > 1) {
      field.crack[i] += dt;
      const limit = ratio > 1.6 ? 0.12 : 1.1;
      if (field.crack[i] >= limit) {
        broken.push({ x: i % grid.width, y: (i / grid.width) | 0, id, ratio });
        field.crack[i] = 0;
      }
    } else if (field.crack[i] > 0) {
      field.crack[i] = Math.max(0, field.crack[i] - dt * 2);
    }
  }
  return broken;
}

/** The overload ratio and carried weight at a cell, for the HUD's hovered-block readout. */
export function loadAt(grid, field, x, y) {
  if (x < 0 || y < 0 || x >= grid.width || y >= grid.height) return null;
  const i = y * grid.width + x;
  return { ratio: field.ratio[i], weight: field.weight[i], capacity: field.capacity[i], cracked: field.crack[i] };
}

/**
 * Solid blocks with nothing solid beneath and no solid neighbour to lean on: they have lost their
 * ground and must fall. Called after a collapse and after a dig.
 */
export function looseCells(grid, field) {
  const { width, height, cells } = grid;
  const loose = [];
  for (let y = height - 2; y >= 0; y -= 1) {
    for (let x = 0; x < width; x += 1) {
      const i = y * width + x;
      const id = cells[i];
      if (id === AIR || id === ROOT || !isSolidId(id)) continue;
      // Keelstones hang where the sky puts them; rootrock is the anchor under everything.
      if (blockOf(id).floating) continue;
      // Cut off from rootrock, a block has nothing holding it: the gloam eats a tower's foot and the
      // rest of the tower comes down with it.
      if (field.connected[i] === 0) {
        loose.push({ x, y, id });
        continue;
      }
      if (getCell(grid, x, y + 1) !== AIR) continue;
      const left = isSolidId(getCell(grid, x - 1, y));
      const right = isSolidId(getCell(grid, x + 1, y));
      if (!left && !right) loose.push({ x, y, id });
    }
  }
  return loose;
}
