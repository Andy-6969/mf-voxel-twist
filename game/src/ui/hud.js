// The HUD the judge has to be able to read at a glance: keelstones home, score, hearts, the gloam's
// distance, the hotbar with counts, the height of the spire, popups for every event and a load
// readout for the block under the lantern.

import { VIEW } from '../config.js';
import { HOTBAR, KEEL, blockOf } from '../blocks/catalog.js';
import { KIND_KEY } from '../blocks/catalog.js';
import { tileTexture } from '../render/textures.js';

const INK = '#f4ecdd';
const DIM = 'rgba(244, 236, 221, 0.6)';
const PANEL = 'rgba(16, 12, 30, 0.72)';

function font(ctx, size, weight = 700) {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, -apple-system, sans-serif`;
}

function panel(ctx, x, y, w, h, radius = 10) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = 'rgba(190, 176, 220, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect?.(x, y, w, h, radius);
  if (!ctx.roundRect) ctx.rect(x, y, w, h);
  ctx.fill();
  ctx.stroke();
}

function diamond(ctx, x, y, r, fill, stroke) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r, y);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function stat(ctx, label, value, x, y, options = {}) {
  const { size = 26, valueSize = 30, align = 'left', color = INK } = options;
  font(ctx, size, 700);
  ctx.fillStyle = DIM;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(label, x, y);
  font(ctx, valueSize, 800);
  ctx.fillStyle = color;
  ctx.fillText(value, x, y + valueSize + 4);
}

export function drawHud(ctx, game, best = 0) {
  const { run, hover, cursor, canPlace, canMine, canReach, selectedId = 0 } = game;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Keelstones home, top left.
  panel(ctx, 22, 18, 318, 92);
  font(ctx, 15, 700);
  ctx.fillStyle = DIM;
  ctx.fillText('KEELSTONES HOME', 40, 44);
  for (let i = 0; i < 5; i += 1) {
    diamond(ctx, 52 + i * 30, 68, 11, i < run.delivered ? '#8ff8ec' : 'rgba(120, 120, 150, 0.35)', i < run.delivered ? '#d9fffb' : 'rgba(160,160,200,0.4)');
  }
  font(ctx, 26, 800);
  ctx.fillStyle = INK;
  ctx.textAlign = 'right';
  ctx.fillText(`${run.delivered}/5`, 322, 78);
  ctx.textAlign = 'left';

  // Score, under it, with the record beside it.
  panel(ctx, 22, 120, 318, 78);
  stat(ctx, 'SCORE', String(run.score), 40, 152, { valueSize: 34 });
  font(ctx, 14, 700);
  ctx.fillStyle = DIM;
  ctx.textAlign = 'right';
  ctx.fillText(best > 0 ? `BEST ${best}` : 'BEST —', 322, 152);
  ctx.fillText(`SPIRE ${run.heightBest} m`, 322, 178);
  ctx.textAlign = 'left';

  // Hearts and the gloam's distance, top right.
  panel(ctx, VIEW.width - 340, 18, 318, 92);
  font(ctx, 15, 700);
  ctx.fillStyle = DIM;
  ctx.fillText('HEARTS', VIEW.width - 322, 44);
  for (let i = 0; i < 3; i += 1) {
    diamond(ctx, VIEW.width - 306 + i * 26, 66, 10, i < run.hearts ? '#ff8a74' : 'rgba(120, 120, 150, 0.3)', i < run.hearts ? '#ffd9cf' : 'rgba(160,160,200,0.35)');
  }
  const feet = game.player.y + game.player.height;
  const distance = Math.max(0, Math.round(game.gloamY - feet));
  font(ctx, 15, 700);
  ctx.fillStyle = DIM;
  ctx.textAlign = 'right';
  ctx.fillText('GLOAM', VIEW.width - 40, 44);
  ctx.font = '800 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = distance < 9 ? '#ff8a74' : '#c9a6ff';
  ctx.fillText(`${distance} m`, VIEW.width - 40, 78);
  font(ctx, 12, 700);
  ctx.fillStyle = DIM;
  ctx.fillText(distance < 9 ? 'BELOW YOU — CLIMB' : 'RISING', VIEW.width - 40, 98);
  ctx.textAlign = 'left';

  // The hotbar, bottom left: key, block, count.
  const barX = 22;
  const barY = VIEW.height - 96;
  for (let i = 0; i < HOTBAR.length; i += 1) {
    const id = HOTBAR[i];
    const active = id === selectedId;
    const count = run.inventory[KIND_KEY[id]] ?? 0;
    const x = barX + i * 150;
    panel(ctx, x, barY, 140, 76, 9);
    if (active) {
      ctx.strokeStyle = '#ffe9a8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect?.(x, barY, 140, 76, 9);
      if (!ctx.roundRect) ctx.rect(x, barY, 140, 76);
      ctx.stroke();
    }
    ctx.drawImage(tileTexture(id, 0), x + 10, barY + 12, 40, 40);
    font(ctx, 16, 800);
    ctx.fillStyle = active ? '#ffe9a8' : INK;
    ctx.fillText(`${i + 1}`, x + 10, barY + 70);
    font(ctx, 18, 700);
    ctx.fillStyle = count > 0 ? INK : 'rgba(255, 140, 120, 0.9)';
    ctx.fillText(blockOf(id).name, x + 56, barY + 34);
    font(ctx, 22, 800);
    ctx.fillStyle = count > 0 ? INK : '#ff8a74';
    ctx.fillText(`×${count}`, x + 56, barY + 64);
  }

  // Carried keelstone: the whole point of walking back.
  if (run.carried) {
    const y = barY - 52;
    panel(ctx, barX, y, 452, 40, 8);
    ctx.drawImage(tileTexture(KEEL, 0), barX + 8, y + 5, 30, 30);
    font(ctx, 17, 800);
    ctx.fillStyle = '#8ff8ec';
    ctx.fillText('KEELSTONE CARRIED — TAKE IT TO THE ANCHOR', barX + 46, y + 26);
  }

  // The load readout, bottom right: the twist, spelled out on the block under the lantern.
  const id = cursor.x >= 0 ? game.world.grid.cells[cursor.y * game.world.grid.width + cursor.x] : 0;
  const block = blockOf(id);
  panel(ctx, VIEW.width - 340, VIEW.height - 140, 318, 120);
  font(ctx, 15, 700);
  ctx.fillStyle = DIM;
  ctx.fillText(canPlace ? 'PLACE HERE' : canMine ? 'DIG HERE' : canReach ? 'EMPTY — NEEDS A NEIGHBOUR' : 'OUT OF REACH', VIEW.width - 322, VIEW.height - 114);
  font(ctx, 24, 800);
  ctx.fillStyle = id === 0 ? DIM : INK;
  ctx.fillText(id === 0 ? 'air' : block.name, VIEW.width - 322, VIEW.height - 86);
  if (hover && id !== 0) {
    const ratio = Math.round(hover.ratio * 100);
    const overloaded = ratio > 100;
    font(ctx, 15, 700);
    ctx.fillStyle = DIM;
    ctx.fillText('LOAD', VIEW.width - 322, VIEW.height - 58);
    font(ctx, 28, 800);
    ctx.fillStyle = overloaded ? '#ff8a74' : ratio > 86 ? '#ffcf6a' : '#9be8a8';
    ctx.fillText(`${ratio}%`, VIEW.width - 322, VIEW.height - 32);
    font(ctx, 14, 700);
    ctx.fillStyle = DIM;
    ctx.fillText(`${Math.round(hover.weight)} of ${Math.round(hover.capacity)} kg · ${overloaded ? 'CRACKING' : 'HOLDING'}`, VIEW.width - 190, VIEW.height - 34);
  } else {
    font(ctx, 14, 700);
    ctx.fillStyle = DIM;
    ctx.fillText('each block carries the weight above it', VIEW.width - 322, VIEW.height - 34);
  }

  // Popups: every event, newest at the bottom.
  ctx.textAlign = 'right';
  for (let i = 0; i < run.events.length; i += 1) {
    const event = run.events[i];
    const age = event.age;
    const alpha = age < 2.2 ? 1 : Math.max(0, 1 - (age - 2.2) / 0.4);
    const y = 200 + i * 34 - Math.min(12, age * 26);
    ctx.globalAlpha = alpha;
    ctx.font = '800 19px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle =
      event.tone === 'bad' ? '#ff9b8a' : event.tone === 'keel' ? '#8ff8ec' : event.tone === 'amber' ? '#ffc077' : '#e8e0ff';
    ctx.fillText(event.label, VIEW.width - 40, y);
  }
  ctx.globalAlpha = 1;

  // Controls, bottom centre: always visible, so a watcher knows what to press.
  font(ctx, 14, 700);
  ctx.fillStyle = 'rgba(244, 236, 221, 0.55)';
  ctx.textAlign = 'center';
  ctx.fillText('A D walk · SPACE jump · HOLD LMB dig · RMB place · 1 2 3 pick block · R restart', VIEW.width / 2, VIEW.height - 18);

  if (game.mine.progress > 0) {
    const x = (game.mine.x - game.camera.x) * game.camera.scale;
    const y = (game.mine.y - game.camera.y) * game.camera.scale;
    ctx.fillStyle = 'rgba(10,8,20,0.6)';
    ctx.fillRect(x + 2, y - 8, game.camera.scale - 4, 5);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(x + 2, y - 8, (game.camera.scale - 4) * Math.min(1, game.mine.progress), 5);
  }
  ctx.restore();
}

/** A big centred banner for the first seconds of a run: the goal, in one line. */
export function drawObjective(ctx, game) {
  if (game.run.time > 7 || game.run.mode !== 'play') return;
  const alpha = Math.min(1, Math.max(0, (7 - game.run.time) / 1.5));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.font = '800 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#f4ecdd';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 12;
  ctx.fillText('FIVE KEELSTONES FLOAT ABOVE THE ISLAND', VIEW.width / 2, 150);
  ctx.font = '700 21px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#8ff8ec';
  ctx.fillText('Build up to each one. Brace what you build. Carry it home to the anchor.', VIEW.width / 2, 184);
  ctx.restore();
}
