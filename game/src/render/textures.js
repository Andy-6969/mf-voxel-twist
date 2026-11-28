// Every block texture is painted in code on a small canvas, once per kind and variant, and reused.
// The palette is the game's own: warm loam over cold slate, honey timber, pale girders, a cyan
// keelstone and an ember amber, all over a violet rootrock.

import { TILE } from '../config.js';
import { AMBER, BLOCKS, BRAMBLE, GIRDER, KEEL, LOAM, ROOT, SLATE, TIMBER, blockOf } from '../blocks/catalog.js';
import { hash2d } from '../random.js';

const cache = new Map();

function canvasFor(size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

/** A deterministic 0..1 noise for a pixel, so a tile always looks the same. */
function noise(id, variant, x, y) {
  return hash2d(x + variant * 37, y + id * 91, id * 7 + 3);
}

function speckle(ctx, size, tones, id, variant, count, alpha) {
  for (let i = 0; i < count; i += 1) {
    const n = noise(id, variant, i * 13 + 5, i * 7 + 11);
    const x = Math.floor(noise(id, variant, i * 3 + 1, i * 5 + 2) * size);
    const y = Math.floor(noise(id, variant, i * 11 + 9, i * 3 + 4) * size);
    ctx.globalAlpha = alpha * (0.5 + n * 0.5);
    ctx.fillStyle = n > 0.5 ? tones[2] : tones[0];
    const s = n > 0.82 ? 2 : 1;
    ctx.fillRect(x, y, s, s);
  }
  ctx.globalAlpha = 1;
}

function paintLoam(ctx, size, tones, id, variant) {
  ctx.fillStyle = tones[1];
  ctx.fillRect(0, 0, size, size);
  speckle(ctx, size, tones, id, variant, 60, 0.55);
  // The living crust: a bright turf line, with roots hanging into the soil.
  ctx.fillStyle = tones[2];
  ctx.fillRect(0, 0, size, Math.max(2, Math.round(size * 0.16)));
  ctx.fillStyle = '#6d9a55';
  for (let x = 0; x < size; x += 3) {
    const h = 1 + Math.floor(noise(id, variant, x, 3) * 3);
    ctx.fillRect(x, 0, 2, h);
  }
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = tones[0];
  for (let i = 0; i < 3; i += 1) {
    const x = 3 + Math.floor(noise(id, variant, i, 17) * (size - 6));
    ctx.fillRect(x, size * 0.4, 1, size * 0.4);
  }
  ctx.globalAlpha = 1;
}

function paintSlate(ctx, size, tones, id, variant) {
  ctx.fillStyle = tones[1];
  ctx.fillRect(0, 0, size, size);
  // Chiselled courses: two bands with a lit top edge.
  const band = Math.round(size / 3);
  for (let b = 0; b < 3; b += 1) {
    const y = b * band;
    ctx.fillStyle = b % 2 === 0 ? tones[0] : tones[1];
    ctx.globalAlpha = 0.55;
    ctx.fillRect(0, y, size, band);
    ctx.globalAlpha = 1;
    ctx.fillStyle = tones[2];
    ctx.globalAlpha = 0.5;
    ctx.fillRect(0, y, size, 1);
    ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = tones[0];
  ctx.globalAlpha = 0.7;
  ctx.beginPath();
  ctx.moveTo(size * 0.2, size * 0.1);
  ctx.lineTo(size * 0.5, size * 0.45);
  ctx.lineTo(size * 0.42, size * 0.8);
  ctx.stroke();
  ctx.globalAlpha = 1;
  speckle(ctx, size, tones, id, variant, 34, 0.4);
}

function paintBramble(ctx, size, tones, id, variant) {
  ctx.fillStyle = tones[0];
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = tones[1];
  for (let x = 1; x < size; x += 4) {
    const h = 4 + Math.floor(noise(id, variant, x, 9) * size * 0.6);
    ctx.fillRect(x, size - h, 3, h);
  }
  ctx.strokeStyle = tones[2];
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i += 1) {
    const x = 2 + Math.floor(noise(id, variant, i, 21) * (size - 4));
    ctx.beginPath();
    ctx.moveTo(x, size);
    ctx.quadraticCurveTo(x + 3, size * 0.5, x + 6, size * 0.25);
    ctx.stroke();
  }
  // Three berries: the only red on the island besides a wound.
  for (let i = 0; i < 3; i += 1) {
    const x = 3 + Math.floor(noise(id, variant, i, 31) * (size - 6));
    const y = 4 + Math.floor(noise(id, variant, i, 41) * (size - 10));
    ctx.fillStyle = '#c8503f';
    ctx.fillRect(x, y, 2, 2);
  }
}

function paintTimber(ctx, size, tones, id, variant) {
  ctx.fillStyle = tones[1];
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = tones[0];
  ctx.globalAlpha = 0.8;
  for (let x = 2; x < size; x += 5) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (noise(id, variant, x, 2) - 0.5) * 3, size);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = tones[2];
  ctx.fillRect(0, 0, size, 2);
  // A knot and two ring lines, the block's signature.
  const kx = 5 + Math.floor(noise(id, variant, 3, 5) * (size - 12));
  const ky = 6 + Math.floor(noise(id, variant, 5, 7) * (size - 12));
  ctx.strokeStyle = tones[0];
  ctx.beginPath();
  ctx.ellipse(kx, ky, 3, 2, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = tones[0];
  ctx.fillRect(kx - 1, ky - 1, 2, 2);
}

function paintGirder(ctx, size, tones, id, variant) {
  ctx.fillStyle = tones[1];
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = tones[2];
  ctx.fillRect(0, 0, size, 2);
  ctx.fillRect(0, 0, 2, size);
  ctx.fillStyle = tones[0];
  ctx.fillRect(0, size - 3, size, 3);
  ctx.fillRect(size - 3, 0, 3, size);
  // The cross-brace every keelwright recognises as the strong one.
  ctx.strokeStyle = tones[0];
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(3, size - 4);
  ctx.lineTo(size - 4, 3);
  ctx.stroke();
  ctx.strokeStyle = tones[2];
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(3, size - 6);
  ctx.lineTo(size - 6, 3);
  ctx.stroke();
  ctx.fillStyle = tones[0];
  for (const [x, y] of [[4, 4], [size - 6, 4], [4, size - 6], [size - 6, size - 6]]) ctx.fillRect(x, y, 2, 2);
}

function paintKeel(ctx, size, tones, id, variant) {
  ctx.fillStyle = tones[0];
  ctx.fillRect(0, 0, size, size);
  // A faceted crystal: three bright plates around a white core.
  ctx.fillStyle = tones[1];
  ctx.beginPath();
  ctx.moveTo(size * 0.5, 1);
  ctx.lineTo(size - 2, size * 0.42);
  ctx.lineTo(size * 0.72, size - 2);
  ctx.lineTo(size * 0.22, size - 2);
  ctx.lineTo(2, size * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = tones[2];
  ctx.beginPath();
  ctx.moveTo(size * 0.5, 2);
  ctx.lineTo(size * 0.66, size * 0.5);
  ctx.lineTo(size * 0.5, size - 3);
  ctx.lineTo(size * 0.34, size * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#eafffb';
  ctx.globalAlpha = 0.9;
  ctx.fillRect(Math.round(size * 0.46), Math.round(size * 0.34), Math.max(2, Math.round(size * 0.1)), Math.max(2, Math.round(size * 0.22)));
  ctx.globalAlpha = 1;
  ctx.strokeStyle = tones[2];
  ctx.globalAlpha = 0.8;
  ctx.beginPath();
  ctx.moveTo(size * 0.2, size * 0.3);
  ctx.lineTo(size * 0.44, size * 0.62);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function paintAmber(ctx, size, tones, id, variant) {
  ctx.fillStyle = tones[0];
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = tones[1];
  ctx.beginPath();
  ctx.moveTo(2, size - 3);
  ctx.lineTo(size * 0.42, 3);
  ctx.lineTo(size - 2, size * 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = tones[2];
  ctx.beginPath();
  ctx.moveTo(size * 0.45, size * 0.2);
  ctx.lineTo(size * 0.8, size * 0.55);
  ctx.lineTo(size * 0.5, size * 0.85);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff1c8';
  ctx.globalAlpha = 0.85;
  ctx.fillRect(Math.round(size * 0.5), Math.round(size * 0.42), 2, 3);
  ctx.globalAlpha = 1;
}

function paintRoot(ctx, size, tones, id, variant) {
  ctx.fillStyle = tones[0];
  ctx.fillRect(0, 0, size, size);
  speckle(ctx, size, tones, id, variant, 28, 0.45);
  ctx.strokeStyle = tones[2];
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i += 1) {
    const x = Math.floor(noise(id, variant, i, 13) * size);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (noise(id, variant, i, 23) - 0.5) * 8, size);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** A dark bottom-right rim and a lit top-left one: the cheap trick that makes a tile read as a block. */
function rim(ctx, size, tones) {
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = 'rgba(10, 8, 20, 0.55)';
  ctx.fillRect(0, size - 1, size, 1);
  ctx.fillRect(size - 1, 0, 1, size);
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = tones[2];
  ctx.fillRect(0, 0, size, 1);
  ctx.fillRect(0, 0, 1, size);
  ctx.globalAlpha = 1;
}

const PAINTERS = {
  [LOAM]: paintLoam,
  [SLATE]: paintSlate,
  [BRAMBLE]: paintBramble,
  [TIMBER]: paintTimber,
  [GIRDER]: paintGirder,
  [KEEL]: paintKeel,
  [AMBER]: paintAmber,
  [ROOT]: paintRoot,
};

/** The painted tile for a block id and variant (0..3), cached. */
export function tileTexture(id, variant = 0) {
  const key = `${id}:${variant & 3}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const block = blockOf(id);
  const size = TILE;
  const canvas = canvasFor(size);
  const ctx = canvas.getContext('2d');
  const painter = PAINTERS[id];
  if (painter) painter(ctx, size, block.tones, id, variant & 3);
  if (block.tones.length > 0) rim(ctx, size, block.tones);
  cache.set(key, canvas);
  return canvas;
}

/** Warm the cache at boot so the first frame of a tower is not painted mid-fall. */
export function warmTextures() {
  for (const block of BLOCKS) {
    if (block.tones.length === 0) continue;
    for (let v = 0; v < 4; v += 1) tileTexture(block.id, v);
  }
}
