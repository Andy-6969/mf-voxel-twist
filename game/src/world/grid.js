// The island as a flat grid of block ids plus one byte of per-cell texture variation. All reads and
// writes go through here, so nothing else has to know how the cells are laid out.

import { AIR, ROOT, blockOf, isSolidId } from '../blocks/catalog.js';

/** A grid of `width` by `height` cells, all air, each with a stable variation byte for its texture. */
export function createGrid(width, height) {
  return {
    width,
    height,
    cells: new Uint8Array(width * height),
    variation: new Uint8Array(width * height),
  };
}

export function cellIndex(grid, x, y) {
  return y * grid.width + x;
}

export function inBounds(grid, x, y) {
  return x >= 0 && y >= 0 && x < grid.width && y < grid.height;
}

/** The block id at a cell; outside the world the sides are rootrock walls and everything else is air. */
export function getCell(grid, x, y) {
  if (x < 0 || x >= grid.width) return ROOT;
  if (y < 0 || y >= grid.height) return AIR;
  return grid.cells[y * grid.width + x];
}

export function setCell(grid, x, y, id, variation = 0) {
  if (!inBounds(grid, x, y)) return false;
  const i = y * grid.width + x;
  grid.cells[i] = id;
  grid.variation[i] = variation;
  return true;
}

/** Solid ground at a cell: a wall on the world's sides, air above and below it. */
export function isSolid(grid, x, y) {
  return isSolidId(getCell(grid, x, y));
}

/** The block at a cell as a catalog entry. */
export function blockAt(grid, x, y) {
  return blockOf(getCell(grid, x, y));
}

/** True when a cell holds nothing at all, so a block or a body may enter it. */
export function isEmpty(grid, x, y) {
  return getCell(grid, x, y) === AIR;
}

/** The whole column's cells from top to bottom, as ids: the load solver reads them. */
export function columnCells(grid, x) {
  const out = new Uint8Array(grid.height);
  for (let y = 0; y < grid.height; y += 1) out[y] = grid.cells[y * grid.width + x];
  return out;
}
